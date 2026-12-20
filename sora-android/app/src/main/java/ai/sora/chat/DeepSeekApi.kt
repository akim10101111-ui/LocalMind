package ai.sora.chat

import android.content.Context
import android.database.Cursor
import android.net.Uri
import android.provider.OpenableColumns
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID

data class SoraTurn(
    val role: String,
    val text: String,
    val fileId: String? = null
)

data class SoraReply(
    val text: String,
    val reasoning: String,
    val title: String?
)

data class UploadedSoraFile(
    val id: String,
    val name: String,
    val mimeType: String
)

object DeepSeekApi {
    private const val BASE_URL = "https://api.deepseek.com"
    private const val MAX_UPLOAD_BYTES = 30 * 1024 * 1024

    suspend fun uploadFile(
        context: Context,
        uri: Uri,
        apiKey: String
    ): UploadedSoraFile = withContext(Dispatchers.IO) {
        val resolver = context.contentResolver
        val mimeType = resolver.getType(uri) ?: "application/octet-stream"
        val fileName = queryDisplayName(context, uri) ?: "attachment"
        val purpose = when {
            mimeType.startsWith("image/") || mimeType.startsWith("text/") ||
                mimeType.contains("csv") || mimeType.contains("json") ||
                mimeType.contains("spreadsheet") -> "user_data"
            mimeType == "application/pdf" ||
                mimeType.contains("word") ||
                mimeType.contains("presentation") -> "rich_layout_recognition"
            else -> throw IllegalArgumentException(
                "Этот формат пока не поддерживается. Выбери изображение, PDF, Word, PowerPoint, таблицу или текстовый файл."
            )
        }

        val bytes = resolver.openInputStream(uri)?.use { input ->
            val output = ByteArrayOutputStream()
            val buffer = ByteArray(8192)
            var total = 0
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                total += count
                require(total <= MAX_UPLOAD_BYTES) {
                    "Файл слишком большой для мобильной загрузки. Ограничение Sora — 30 МБ."
                }
                output.write(buffer, 0, count)
            }
            output.toByteArray()
        } ?: throw IllegalStateException("Не удалось открыть выбранный файл")

        val boundary = "SoraBoundary-${UUID.randomUUID()}"
        val safeName = fileName.replace("\"", "_").replace("\r", "_").replace("\n", "_")
        val prefix = buildString {
            append("--").append(boundary).append("\r\n")
            append("Content-Disposition: form-data; name=\"purpose\"\r\n\r\n")
            append(purpose).append("\r\n")
            append("--").append(boundary).append("\r\n")
            append("Content-Disposition: form-data; name=\"file\"; filename=\"")
            append(safeName).append("\"\r\n")
            append("Content-Type: ").append(mimeType).append("\r\n\r\n")
        }.toByteArray(Charsets.UTF_8)
        val suffix = "\r\n--$boundary--\r\n".toByteArray(Charsets.UTF_8)

        val connection = (URL("$BASE_URL/files").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 30_000
            readTimeout = 120_000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $apiKey")
            setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
            setFixedLengthStreamingMode(prefix.size + bytes.size + suffix.size)
        }

        try {
            DataOutputStream(connection.outputStream).use { output ->
                output.write(prefix)
                output.write(bytes)
                output.write(suffix)
                output.flush()
            }
            val response = readResponse(connection)
            val id = JSONObject(response).optString("id")
            require(id.isNotBlank() && id != "null") {
                "Сервис не вернул идентификатор файла"
            }
            UploadedSoraFile(id, fileName, mimeType)
        } finally {
            connection.disconnect()
        }
    }

    suspend fun complete(
        apiKey: String,
        model: String,
        turns: List<SoraTurn>,
        thinking: Boolean,
        webSearch: Boolean
    ): SoraReply = withContext(Dispatchers.IO) {
        require(apiKey.isNotBlank()) { "Добавь API-ключ в настройках Sora." }
        require(turns.isNotEmpty()) { "Нет сообщений для отправки." }

        val messages = JSONArray()
        messages.put(
            JSONObject()
                .put("role", "system")
                .put(
                    "content",
                    "You are Sora, a helpful, accurate and multilingual AI assistant. " +
                        "Answer in the language used by the user. Be clear and honest about uncertainty."
                )
        )

        turns.forEach { turn ->
            val message = JSONObject().put("role", turn.role)
            if (turn.role == "user" && !turn.fileId.isNullOrBlank()) {
                val parts = JSONArray()
                if (turn.text.isNotBlank()) {
                    parts.put(JSONObject().put("type", "text").put("text", turn.text))
                }
                parts.put(
                    JSONObject()
                        .put("type", "file")
                        .put("file_id", turn.fileId)
                )
                message.put("content", parts)
            } else {
                message.put("content", turn.text)
            }
            messages.put(message)
        }

        val body = JSONObject()
            .put("model", model)
            .put("messages", messages)
            .put("thinking", JSONObject().put("type", if (thinking) "enabled" else "disabled"))
            .put("safety_check", JSONObject().put("level", "high"))
            .put("stream", false)

        // DeepSeek returns conversation titles inside choices[0].message.title.
        // Request a title only on the first user turn, as recommended by the API.
        if (turns.count { it.role == "user" } == 1) {
            body.put("title", JSONObject().put("enabled", true))
        }

        if (webSearch) {
            val tools = JSONArray()
                .put(JSONObject().put("type", "deepseek_web_search"))
                .put(JSONObject().put("type", "deepseek_read_url"))
            body.put("tools", tools)
            body.put("tool_choice", "auto")
        }

        val connection = (URL("$BASE_URL/chat/completions").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 30_000
            readTimeout = 180_000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $apiKey")
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            setRequestProperty("Accept", "application/json")
        }

        try {
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val raw = readResponse(connection)
            val root = JSONObject(raw)
            val message = root.getJSONArray("choices")
                .getJSONObject(0)
                .getJSONObject("message")
            val content = message.optString("content").trim()
            val reasoning = message.optString("reasoning_content").trim()
            val title = message.optString("title").takeIf { it.isNotBlank() && it != "null" }
            if (content.isBlank() && reasoning.isBlank()) {
                throw IllegalStateException("Сервис вернул пустой ответ. Попробуй ещё раз.")
            }
            SoraReply(
                text = content.ifBlank { "Ответ завершён без текстовой части." },
                reasoning = reasoning,
                title = title
            )
        } finally {
            connection.disconnect()
        }
    }

    private fun queryDisplayName(context: Context, uri: Uri): String? {
        var cursor: Cursor? = null
        return try {
            cursor = context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            if (cursor != null && cursor.moveToFirst()) {
                cursor.getString(cursor.getColumnIndexOrThrow(OpenableColumns.DISPLAY_NAME))
            } else {
                null
            }
        } catch (_: Exception) {
            null
        } finally {
            cursor?.close()
        }
    }

    private fun readResponse(connection: HttpURLConnection): String {
        val status = connection.responseCode
        val stream = if (status in 200..299) connection.inputStream else connection.errorStream
        val text = stream?.use { input ->
            BufferedReader(InputStreamReader(input, Charsets.UTF_8)).use { it.readText() }
        }.orEmpty()
        if (status !in 200..299) {
            val detail = runCatching {
                JSONObject(text).optJSONObject("error")?.optString("message")
            }.getOrNull().orEmpty()
            throw IllegalStateException(
                detail.ifBlank { text.take(600).ifBlank { "Ошибка сервера HTTP $status" } }
            )
        }
        return text
    }
}
