package ai.sora.chat

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.weight
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Archive
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.ThumbDown
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

private val SoraBlue = Color(0xFF4D6BFE)
private val SoraBlueSoft = Color(0xFF8EA2FF)
private val DarkBg = Color(0xFF17181D)
private val DarkPanel = Color(0xFF202127)
private val DarkPanel2 = Color(0xFF2B2D34)
private val DarkText = Color(0xFFF3F4F6)
private val DarkMuted = Color(0xFF9CA1AB)
private val LightBg = Color(0xFFFFFFFF)
private val LightPanel = Color(0xFFFFFFFF)
private val LightPanel2 = Color(0xFFF3F4F6)
private val LightText = Color(0xFF202124)
private val LightMuted = Color(0xFF858A95)

data class SoraMessage(
    val id: String,
    val role: String,
    val text: String,
    val reasoning: String = "",
    val fileId: String? = null,
    val fileName: String? = null,
    val isError: Boolean = false
)

data class SoraConversation(
    val id: String,
    val title: String,
    val updatedAt: Long,
    val messages: List<SoraMessage>
)

private object SoraLocalData {
    private const val PREFS = "sora_app_preferences"
    private const val CHATS = "conversations"
    private const val DARK = "dark_mode"
    private const val MODEL = "model"

    fun preferences(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun loadChats(context: Context): List<SoraConversation> {
        val raw = preferences(context).getString(CHATS, null) ?: return emptyList()
        return runCatching {
            val root = JSONArray(raw)
            buildList {
                for (i in 0 until root.length()) {
                    val item = root.getJSONObject(i)
                    val messagesJson = item.optJSONArray("messages") ?: JSONArray()
                    val messages = buildList {
                        for (j in 0 until messagesJson.length()) {
                            val msg = messagesJson.getJSONObject(j)
                            add(
                                SoraMessage(
                                    id = msg.optString("id", UUID.randomUUID().toString()),
                                    role = msg.optString("role", "assistant"),
                                    text = msg.optString("text"),
                                    reasoning = msg.optString("reasoning"),
                                    fileId = msg.optString("fileId").takeIf { it.isNotBlank() && it != "null" },
                                    fileName = msg.optString("fileName").takeIf { it.isNotBlank() && it != "null" },
                                    isError = msg.optBoolean("isError")
                                )
                            )
                        }
                    }
                    add(
                        SoraConversation(
                            id = item.optString("id"),
                            title = item.optString("title", "Новый диалог"),
                            updatedAt = item.optLong("updatedAt"),
                            messages = messages
                        )
                    )
                }
            }.sortedByDescending { it.updatedAt }
        }.getOrDefault(emptyList())
    }

    fun saveChats(context: Context, chats: List<SoraConversation>) {
        val root = JSONArray()
        chats.forEach { chat ->
            val messages = JSONArray()
            chat.messages.forEach { message ->
                messages.put(
                    JSONObject()
                        .put("id", message.id)
                        .put("role", message.role)
                        .put("text", message.text)
                        .put("reasoning", message.reasoning)
                        .put("fileId", message.fileId)
                        .put("fileName", message.fileName)
                        .put("isError", message.isError)
                )
            }
            root.put(
                JSONObject()
                    .put("id", chat.id)
                    .put("title", chat.title)
                    .put("updatedAt", chat.updatedAt)
                    .put("messages", messages)
            )
        }
        preferences(context).edit().putString(CHATS, root.toString()).apply()
    }

    fun isDark(context: Context): Boolean =
        preferences(context).getBoolean(DARK, false)

    fun setDark(context: Context, value: Boolean) {
        preferences(context).edit().putBoolean(DARK, value).apply()
    }

    fun model(context: Context): String =
        preferences(context).getString(MODEL, "deepseek-flash") ?: "deepseek-flash"

    fun setModel(context: Context, value: String) {
        preferences(context).edit().putString(MODEL, value).apply()
    }

    fun exportChats(chats: List<SoraConversation>): String {
        val root = JSONArray()
        chats.forEach { chat ->
            val messages = JSONArray()
            chat.messages.forEach { messages.put(JSONObject().put("role", it.role).put("content", it.text)) }
            root.put(JSONObject().put("title", chat.title).put("messages", messages))
        }
        return JSONObject().put("app", "Sora").put("exportedAt", System.currentTimeMillis())
            .put("conversations", root).toString(2)
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { SoraApp() }
    }
}

@Composable
private fun SoraApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var isDark by remember { mutableStateOf(SoraLocalData.isDark(context)) }
    var chats by remember { mutableStateOf(SoraLocalData.loadChats(context)) }
    var activeChatId by remember { mutableStateOf<String?>(null) }
    var page by remember { mutableStateOf("chat") }
    val drawerState = androidx.compose.material3.rememberDrawerState(androidx.compose.material3.DrawerValue.Closed)
    var draft by remember { mutableStateOf("") }
    var attachmentUri by remember { mutableStateOf<Uri?>(null) }
    var attachmentName by remember { mutableStateOf<String?>(null) }
    var isSending by remember { mutableStateOf(false) }
    var selectedModel by remember { mutableStateOf(SoraLocalData.model(context)) }
    var searchHistory by remember { mutableStateOf("") }
    var showDeleteAll by remember { mutableStateOf(false) }
    var pendingThinking by remember { mutableStateOf(false) }
    var pendingSearch by remember { mutableStateOf(false) }
    var keyRevision by remember { mutableStateOf(0) }
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current

    val colors = if (isDark) {
        darkColorScheme(
            primary = SoraBlue,
            secondary = SoraBlueSoft,
            background = DarkBg,
            surface = DarkPanel,
            surfaceVariant = DarkPanel2,
            onBackground = DarkText,
            onSurface = DarkText,
            onSurfaceVariant = DarkMuted
        )
    } else {
        lightColorScheme(
            primary = Color(0xFF315FE8),
            secondary = SoraBlue,
            background = LightBg,
            surface = LightPanel,
            surfaceVariant = LightPanel2,
            onBackground = LightText,
            onSurface = LightText,
            onSurfaceVariant = LightMuted
        )
    }

    fun persist(next: List<SoraConversation>) {
        chats = next.sortedByDescending { it.updatedAt }
        SoraLocalData.saveChats(context, chats)
    }

    fun upsert(conversation: SoraConversation) {
        persist(chats.filterNot { it.id == conversation.id } + conversation)
    }

    fun startNewChat() {
        activeChatId = null
        page = "chat"
        draft = ""
        attachmentUri = null
        attachmentName = null
        scope.launch { drawerState.close() }
    }

    val activeChat = chats.firstOrNull { it.id == activeChatId }

    val filePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            attachmentUri = uri
            attachmentName = context.contentResolver.query(
                uri,
                arrayOf(android.provider.OpenableColumns.DISPLAY_NAME),
                null,
                null,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            } ?: uri.lastPathSegment ?: "Файл"
        }
    }

    val speechLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val recognized = result.data
            ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            ?.firstOrNull()
        if (!recognized.isNullOrBlank()) draft = listOf(draft, recognized).filter { it.isNotBlank() }.joinToString(" ")
    }

    val audioPermission = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                putExtra(RecognizerIntent.EXTRA_PROMPT, "Говорите — Sora преобразует речь в текст")
            }
            runCatching { speechLauncher.launch(intent) }
                .onFailure { Toast.makeText(context, "Голосовой ввод недоступен на этом устройстве", Toast.LENGTH_SHORT).show() }
        } else {
            Toast.makeText(context, "Для голосового ввода нужен доступ к микрофону", Toast.LENGTH_SHORT).show()
        }
    }

    var tts by remember { mutableStateOf<TextToSpeech?>(null) }
    DisposableEffect(context) {
        val engine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale.getDefault()
            }
        }
        tts = engine
        onDispose {
            engine.stop()
            engine.shutdown()
            tts = null
        }
    }

    fun sendMessage() {
        val text = draft.trim()
        val pickedUri = attachmentUri
        val pickedName = attachmentName
        if ((text.isEmpty() && pickedUri == null) || isSending) return
        val apiKey = SecureKeyStore.read(context)
        if (apiKey.isNullOrBlank()) {
            page = "settings"
            Toast.makeText(context, "Сначала добавь API-ключ в настройках Sora", Toast.LENGTH_LONG).show()
            return
        }

        val now = System.currentTimeMillis()
        val old = activeChat ?: SoraConversation(
            id = UUID.randomUUID().toString(),
            title = text.take(42).ifBlank { pickedName ?: "Новый диалог" },
            updatedAt = now,
            messages = emptyList()
        )
        val userMessage = SoraMessage(
            id = UUID.randomUUID().toString(),
            role = "user",
            text = text.ifBlank { "Посмотри, пожалуйста, прикреплённый файл." },
            fileName = pickedName
        )
        val initial = old.copy(
            updatedAt = now,
            messages = old.messages + userMessage
        )
        upsert(initial)
        activeChatId = old.id
        draft = ""
        attachmentUri = null
        attachmentName = null
        isSending = true

        scope.launch {
            try {
                var readyMessage = userMessage
                if (pickedUri != null) {
                    val uploaded = DeepSeekApi.uploadFile(context, pickedUri, apiKey)
                    readyMessage = userMessage.copy(
                        fileId = uploaded.id,
                        fileName = uploaded.name
                    )
                    val withFile = initial.copy(
                        messages = initial.messages.map { if (it.id == userMessage.id) readyMessage else it }
                    )
                    upsert(withFile)
                }

                val current = chats.firstOrNull { it.id == old.id } ?: initial
                val turns = current.messages.map {
                    SoraTurn(
                        role = it.role,
                        text = it.text,
                        fileId = it.fileId
                    )
                }
                val reply = DeepSeekApi.complete(
                    apiKey = apiKey,
                    model = selectedModel,
                    turns = turns,
                    thinking = pendingThinking,
                    webSearch = pendingSearch
                )
                val assistant = SoraMessage(
                    id = UUID.randomUUID().toString(),
                    role = "assistant",
                    text = reply.text,
                    reasoning = reply.reasoning
                )
                val finalChat = current.copy(
                    title = reply.title ?: current.title,
                    updatedAt = System.currentTimeMillis(),
                    messages = current.messages + assistant
                )
                upsert(finalChat)
                pendingThinking = false
                pendingSearch = false
            } catch (error: Exception) {
                val current = chats.firstOrNull { it.id == old.id } ?: initial
                val failure = SoraMessage(
                    id = UUID.randomUUID().toString(),
                    role = "assistant",
                    text = error.message ?: "Не удалось получить ответ. Проверь подключение и настройки API.",
                    isError = true
                )
                upsert(current.copy(
                    updatedAt = System.currentTimeMillis(),
                    messages = current.messages + failure
                ))
            } finally {
                isSending = false
            }
        }
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = colors.surface,
                modifier = Modifier.width(304.dp)
            ) {
                DrawerContent(
                    isDark = isDark,
                    chats = chats,
                    search = searchHistory,
                    onSearch = { searchHistory = it },
                    onNewChat = { startNewChat() },
                    onOpenChat = {
                        activeChatId = it
                        page = "chat"
                        scope.launch { drawerState.close() }
                    },
                    onOpenSettings = {
                        page = "settings"
                        scope.launch { drawerState.close() }
                    },
                    onOpenAbout = {
                        page = "about"
                        scope.launch { drawerState.close() }
                    },
                    onDeleteChat = { id ->
                        persist(chats.filterNot { it.id == id })
                        if (activeChatId == id) activeChatId = null
                    }
                )
            }
        },
        gesturesEnabled = true
    ) {
        Scaffold(
            containerColor = colors.background,
            contentWindowInsets = WindowInsets.safeDrawing,
            topBar = {
                SoraTopBar(
                    title = when (page) {
                        "settings" -> "Настройки"
                        "about" -> "О Sora"
                        else -> activeChat?.title ?: "Sora"
                    },
                    onMenu = { scope.launch { drawerState.open() } },
                    onNewChat = { startNewChat() },
                    showBack = page != "chat",
                    onBack = { page = "chat" },
                    isDark = isDark
                )
            },
            bottomBar = {
                if (page == "chat") {
                    ChatComposer(
                        text = draft,
                        onTextChange = { draft = it },
                        attachmentName = attachmentName,
                        onRemoveAttachment = {
                            attachmentUri = null
                            attachmentName = null
                        },
                        thinking = pendingThinking,
                        onThinkingChange = { pendingThinking = it },
                        webSearch = pendingSearch,
                        onWebSearchChange = { pendingSearch = it },
                        sending = isSending,
                        onAttach = {
                            filePicker.launch(
                                arrayOf(
                                    "image/*",
                                    "application/pdf",
                                    "application/msword",
                                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                                    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                    "text/*"
                                )
                            )
                        },
                        onVoice = {
                            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                                putExtra(RecognizerIntent.EXTRA_PROMPT, "Говорите — Sora преобразует речь в текст")
                            }
                            if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                                runCatching { speechLauncher.launch(intent) }.onFailure {
                                    Toast.makeText(context, "Голосовой ввод недоступен", Toast.LENGTH_SHORT).show()
                                }
                            } else {
                                audioPermission.launch(Manifest.permission.RECORD_AUDIO)
                            }
                        },
                        onSend = { sendMessage() },
                        isDark = isDark
                    )
                }
            }
        ) { padding ->
            when (page) {
                "settings" -> SettingsScreen(
                    apiKeyRevision = keyRevision,
                    onKeySaved = { keyRevision += 1 },
                    model = selectedModel,
                    onModelChange = {
                        selectedModel = it
                        SoraLocalData.setModel(context, it)
                    },
                    isDark = isDark,
                    onDarkChange = {
                        isDark = it
                        SoraLocalData.setDark(context, it)
                    },
                    onExport = {
                        val intent = Intent(Intent.ACTION_SEND).apply {
                            type = "application/json"
                            putExtra(Intent.EXTRA_SUBJECT, "Sora — экспорт диалогов")
                            putExtra(Intent.EXTRA_TEXT, SoraLocalData.exportChats(chats))
                        }
                        context.startActivity(Intent.createChooser(intent, "Экспорт диалогов"))
                    },
                    onDeleteAll = { showDeleteAll = true },
                    onAbout = { page = "about" },
                    modifier = Modifier.padding(padding)
                )
                "about" -> AboutScreen(
                    isDark = isDark,
                    onBack = { page = "settings" },
                    modifier = Modifier.padding(padding)
                )
                else -> ChatBody(
                    conversation = activeChat,
                    sending = isSending,
                    isDark = isDark,
                    onSuggestion = { draft = it },
                    onCopy = { text ->
                        clipboard.setText(AnnotatedString(text))
                    },
                    onSpeak = { text ->
                        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "sora-answer")
                    },
                    modifier = Modifier.padding(padding)
                )
            }
        }
    }

    if (showDeleteAll) {
        AlertDialog(
            onDismissRequest = { showDeleteAll = false },
            title = { Text("Удалить все диалоги?") },
            text = { Text("История Sora будет удалена с этого устройства. Это действие нельзя отменить.") },
            confirmButton = {
                TextButton(onClick = {
                    persist(emptyList())
                    activeChatId = null
                    showDeleteAll = false
                }) { Text("Удалить", color = Color(0xFFE45B65)) }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteAll = false }) { Text("Отмена") }
            },
            containerColor = colors.surface,
            titleContentColor = colors.onSurface,
            textContentColor = colors.onSurfaceVariant
        )
    }
}

@Composable
private fun SoraTopBar(
    title: String,
    onMenu: () -> Unit,
    onNewChat: () -> Unit,
    showBack: Boolean,
    onBack: () -> Unit,
    isDark: Boolean
) {
    val panel = if (isDark) DarkBg else LightBg
    val text = if (isDark) DarkText else LightText
    Surface(
        color = panel,
        shadowElevation = 0.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp)
                .padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = if (showBack) onBack else onMenu) {
                Icon(
                    if (showBack) Icons.AutoMirrored.Filled.ArrowBack else Icons.Default.Menu,
                    contentDescription = if (showBack) "Назад" else "Открыть меню",
                    tint = text,
                    modifier = Modifier.size(22.dp)
                )
            }
            Text(
                text = title,
                modifier = Modifier.weight(1f),
                fontSize = 16.sp,
                fontWeight = FontWeight.SemiBold,
                color = text,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            IconButton(onClick = onNewChat) {
                Icon(
                    Icons.Default.Edit,
                    contentDescription = "Новый чат",
                    tint = text,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}

@Composable
private fun DrawerContent(
    isDark: Boolean,
    chats: List<SoraConversation>,
    search: String,
    onSearch: (String) -> Unit,
    onNewChat: () -> Unit,
    onOpenChat: (String) -> Unit,
    onOpenSettings: () -> Unit,
    onOpenAbout: () -> Unit,
    onDeleteChat: (String) -> Unit
) {
    val text = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted
    val panel = if (isDark) DarkPanel else Color(0xFFFAFBFC)
    var menuFor by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(panel)
            .padding(horizontal = 15.dp, vertical = 17.dp)
    ) {
        Row(
            modifier = Modifier.padding(start = 4.dp, bottom = 22.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            SoraLogo(size = 34.dp)
            Spacer(Modifier.width(10.dp))
            Text("Sora", color = text, fontSize = 21.sp, fontWeight = FontWeight.Bold)
        }

        Button(
            onClick = onNewChat,
            modifier = Modifier.fillMaxWidth().height(46.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isDark) Color(0xFF29395F) else Color(0xFFE8EEFF),
                contentColor = if (isDark) Color(0xFFB7C6FF) else SoraBlue
            ),
            elevation = ButtonDefaults.buttonElevation(defaultElevation = 0.dp)
        ) {
            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(19.dp))
            Spacer(Modifier.width(9.dp))
            Text("Новый чат", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
        }

        Spacer(Modifier.height(13.dp))
        OutlinedTextField(
            value = search,
            onValueChange = onSearch,
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            placeholder = { Text("Поиск по истории", color = muted, fontSize = 13.sp) },
            leadingIcon = { Icon(Icons.Default.Search, null, tint = muted, modifier = Modifier.size(19.dp)) },
            shape = RoundedCornerShape(13.dp),
            colors = TextFieldDefaults.colors(
                focusedContainerColor = if (isDark) DarkPanel2 else Color.White,
                unfocusedContainerColor = if (isDark) DarkPanel2 else Color.White,
                focusedIndicatorColor = SoraBlue,
                unfocusedIndicatorColor = if (isDark) Color(0xFF3A3D46) else Color(0xFFE5E7EB)
            )
        )

        Spacer(Modifier.height(20.dp))
        Text("ИСТОРИЯ", color = muted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            val filtered = chats.filter { it.title.contains(search, ignoreCase = true) }
            items(filtered, key = { it.id }) { chat ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(11.dp))
                        .clickable { onOpenChat(chat.id) }
                        .padding(start = 10.dp, end = 2.dp, top = 9.dp, bottom = 9.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Default.Forum, null, tint = muted, modifier = Modifier.size(17.dp))
                    Spacer(Modifier.width(9.dp))
                    Text(
                        chat.title,
                        modifier = Modifier.weight(1f),
                        color = text,
                        fontSize = 13.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Box {
                        IconButton(onClick = { menuFor = chat.id }, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Default.MoreHoriz, "Действия", tint = muted, modifier = Modifier.size(18.dp))
                        }
                        DropdownMenu(expanded = menuFor == chat.id, onDismissRequest = { menuFor = null }) {
                            DropdownMenuItem(
                                text = { Text("Удалить диалог") },
                                leadingIcon = { Icon(Icons.Default.Delete, null) },
                                onClick = {
                                    menuFor = null
                                    onDeleteChat(chat.id)
                                }
                            )
                        }
                    }
                }
            }
            if (filtered.isEmpty()) {
                item {
                    Text(
                        if (search.isBlank()) "Здесь появятся твои диалоги" else "Ничего не найдено",
                        color = muted,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(vertical = 12.dp)
                    )
                }
            }
        }

        Divider(color = if (isDark) Color(0xFF363941) else Color(0xFFE8E9ED))
        Spacer(Modifier.height(7.dp))
        DrawerAction(Icons.Default.Settings, "Настройки", text, muted, onOpenSettings)
        DrawerAction(Icons.Default.Info, "О Sora", text, muted, onOpenAbout)
    }
}

@Composable
private fun DrawerAction(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    text: Color,
    muted: Color,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(11.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 8.dp, vertical = 13.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = muted, modifier = Modifier.size(19.dp))
        Spacer(Modifier.width(12.dp))
        Text(label, color = text, fontSize = 14.sp)
    }
}

@Composable
private fun ChatBody(
    conversation: SoraConversation?,
    sending: Boolean,
    isDark: Boolean,
    onSuggestion: (String) -> Unit,
    onCopy: (String) -> Unit,
    onSpeak: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val text = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted
    val messages = conversation?.messages.orEmpty()

    if (messages.isEmpty()) {
        Column(
            modifier = modifier
                .fillMaxSize()
                .padding(horizontal = 22.dp, vertical = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Box(
                modifier = Modifier
                    .size(76.dp)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF252F4A) else Color(0xFFF0F3FF)),
                contentAlignment = Alignment.Center
            ) {
                SoraLogo(size = 58.dp)
            }
            Spacer(Modifier.height(22.dp))
            Text(
                "Привет! Я Sora.",
                color = text,
                fontSize = 27.sp,
                fontWeight = FontWeight.SemiBold
            )
            Spacer(Modifier.height(8.dp))
            Text(
                "Чем могу помочь сегодня?",
                color = muted,
                fontSize = 15.sp
            )
            Spacer(Modifier.height(28.dp))
            Column(modifier = Modifier.fillMaxWidth()) {
                SuggestionCard("Объясни сложную тему простыми словами", isDark) {
                    onSuggestion("Объясни сложную тему простыми словами: ")
                }
                SuggestionCard("Помоги написать или исправить код", isDark) {
                    onSuggestion("Помоги написать или исправить код: ")
                }
                SuggestionCard("Составь план и разложи задачу по шагам", isDark) {
                    onSuggestion("Составь план и разложи задачу по шагам: ")
                }
            }
        }
    } else {
        LazyColumn(
            modifier = modifier.fillMaxSize(),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(
                start = 17.dp,
                end = 17.dp,
                top = 17.dp,
                bottom = 28.dp
            ),
            verticalArrangement = Arrangement.spacedBy(19.dp)
        ) {
            items(messages, key = { it.id }) { message ->
                MessageCard(
                    message = message,
                    isDark = isDark,
                    onCopy = { onCopy(message.text) },
                    onSpeak = { onSpeak(message.text) }
                )
            }
            if (sending) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(17.dp),
                            color = SoraBlue,
                            strokeWidth = 2.dp
                        )
                        Spacer(Modifier.width(10.dp))
                        Text("Sora готовит ответ…", color = muted, fontSize = 13.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun SuggestionCard(
    label: String,
    isDark: Boolean,
    onClick: () -> Unit
) {
    Surface(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        shape = RoundedCornerShape(15.dp),
        color = if (isDark) Color(0xFF20232B) else Color.White,
        border = BorderStroke(
            1.dp,
            if (isDark) Color(0xFF353945) else Color(0xFFE7E9ED)
        ),
        tonalElevation = 0.dp
    ) {
        Text(
            label,
            modifier = Modifier.fillMaxWidth().padding(horizontal = 15.dp, vertical = 14.dp),
            color = if (isDark) DarkText else LightText,
            fontSize = 13.sp,
            lineHeight = 18.sp
        )
    }
}

@Composable
private fun MessageCard(
    message: SoraMessage,
    isDark: Boolean,
    onCopy: () -> Unit,
    onSpeak: () -> Unit
) {
    val user = message.role == "user"
    val text = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted
    val userPanel = if (isDark) Color(0xFF292D38) else Color(0xFFF1F2F4)
    var showReasoning by remember(message.id) { mutableStateOf(false) }
    var feedback by remember(message.id) { mutableStateOf(0) }

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (user) Alignment.End else Alignment.Start
    ) {
        if (user) {
            Column(
                modifier = Modifier
                    .fillMaxWidth(0.9f)
                    .clip(RoundedCornerShape(18.dp))
                    .background(userPanel)
                    .padding(horizontal = 15.dp, vertical = 12.dp)
            ) {
                Text(message.text, color = text, fontSize = 15.sp, lineHeight = 22.sp)
                if (!message.fileName.isNullOrBlank()) {
                    Spacer(Modifier.height(7.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Description, null, tint = SoraBlue, modifier = Modifier.size(17.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(message.fileName, color = muted, fontSize = 12.sp, maxLines = 1)
                    }
                }
            }
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                SoraLogo(size = 24.dp)
                Spacer(Modifier.width(8.dp))
                Text("Sora", color = text, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.height(9.dp))
            if (message.isError) {
                Text(
                    message.text,
                    color = Color(0xFFE46B75),
                    fontSize = 14.sp,
                    lineHeight = 21.sp
                )
            } else {
                androidx.compose.foundation.text.selection.SelectionContainer {
                    Text(
                        message.text,
                        color = text,
                        fontSize = 15.sp,
                        lineHeight = 23.sp
                    )
                }
            }
            if (message.reasoning.isNotBlank()) {
                Spacer(Modifier.height(10.dp))
                OutlinedButton(
                    onClick = { showReasoning = !showReasoning },
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(50)
                ) {
                    Icon(Icons.Default.AutoAwesome, null, tint = SoraBlue, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(if (showReasoning) "Скрыть ход рассуждений" else "Показать ход рассуждений", fontSize = 12.sp)
                }
                if (showReasoning) {
                    Text(
                        message.reasoning,
                        color = muted,
                        fontSize = 13.sp,
                        lineHeight = 20.sp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (isDark) DarkPanel else LightPanel)
                            .padding(12.dp)
                    )
                }
            }
            if (!message.isError) {
                Row(
                    modifier = Modifier.padding(top = 7.dp),
                    horizontalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    IconButton(onClick = onCopy, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.Default.ContentCopy, "Скопировать", tint = muted, modifier = Modifier.size(17.dp))
                    }
                    IconButton(onClick = onSpeak, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.Default.VolumeUp, "Прочитать вслух", tint = muted, modifier = Modifier.size(18.dp))
                    }
                    IconButton(onClick = { feedback = if (feedback == 1) 0 else 1 }, modifier = Modifier.size(34.dp)) {
                        Icon(
                            Icons.Default.ThumbUp,
                            "Полезный ответ",
                            tint = if (feedback == 1) SoraBlue else muted,
                            modifier = Modifier.size(17.dp)
                        )
                    }
                    IconButton(onClick = { feedback = if (feedback == -1) 0 else -1 }, modifier = Modifier.size(34.dp)) {
                        Icon(
                            Icons.Default.ThumbDown,
                            "Неполезный ответ",
                            tint = if (feedback == -1) SoraBlue else muted,
                            modifier = Modifier.size(17.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ChatComposer(
    text: String,
    onTextChange: (String) -> Unit,
    attachmentName: String?,
    onRemoveAttachment: () -> Unit,
    thinking: Boolean,
    onThinkingChange: (Boolean) -> Unit,
    webSearch: Boolean,
    onWebSearchChange: (Boolean) -> Unit,
    sending: Boolean,
    onAttach: () -> Unit,
    onVoice: () -> Unit,
    onSend: () -> Unit,
    isDark: Boolean
) {
    val panel = if (isDark) DarkBg else LightBg
    val field = if (isDark) Color(0xFF24262D) else Color(0xFFF3F4F6)
    val textColor = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(panel)
            .padding(start = 12.dp, end = 12.dp, top = 8.dp, bottom = 7.dp)
    ) {
        if (!attachmentName.isNullOrBlank()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 8.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(field)
                    .padding(horizontal = 11.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.Default.Description, null, tint = SoraBlue, modifier = Modifier.size(17.dp))
                Spacer(Modifier.width(7.dp))
                Text(
                    attachmentName,
                    color = textColor,
                    fontSize = 12.sp,
                    maxLines = 1,
                    modifier = Modifier.weight(1f)
                )
                IconButton(onClick = onRemoveAttachment, modifier = Modifier.size(28.dp)) {
                    Icon(Icons.Default.Close, "Удалить вложение", tint = muted, modifier = Modifier.size(16.dp))
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(23.dp))
                .background(field)
                .padding(start = 14.dp, end = 7.dp, top = 8.dp, bottom = 6.dp)
        ) {
            BasicTextField(
                value = text,
                onValueChange = onTextChange,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 5.dp, bottom = 5.dp, end = 5.dp),
                textStyle = MaterialTheme.typography.bodyLarge.copy(
                    color = textColor,
                    fontSize = 15.sp,
                    lineHeight = 21.sp
                ),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(SoraBlue),
                minLines = 1,
                maxLines = 4,
                keyboardOptions = KeyboardOptions(
                    capitalization = KeyboardCapitalization.Sentences,
                    keyboardType = KeyboardType.Text
                ),
                decorationBox = { inner ->
                    Box {
                        if (text.isEmpty()) {
                            Text("Сообщение для Sora", color = muted, fontSize = 15.sp)
                        }
                        inner()
                    }
                }
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onAttach, modifier = Modifier.size(35.dp)) {
                    Icon(Icons.Default.Add, "Прикрепить файл", tint = muted, modifier = Modifier.size(21.dp))
                }
                Spacer(Modifier.weight(1f))
                if (text.isBlank() && attachmentName.isNullOrBlank()) {
                    IconButton(onClick = onVoice, modifier = Modifier.size(35.dp)) {
                        Icon(Icons.Default.Mic, "Голосовой ввод", tint = muted, modifier = Modifier.size(20.dp))
                    }
                } else {
                    IconButton(
                        onClick = onSend,
                        enabled = !sending,
                        modifier = Modifier
                            .size(35.dp)
                            .clip(CircleShape)
                            .background(SoraBlue)
                    ) {
                        if (sending) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                color = Color.White,
                                strokeWidth = 2.dp
                            )
                        } else {
                            Icon(
                                Icons.AutoMirrored.Filled.Send,
                                "Отправить",
                                tint = Color.White,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(8.dp))
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(7.dp)
        ) {
            ModeChip(
                label = "Думать",
                icon = Icons.Default.AutoAwesome,
                selected = thinking,
                onClick = { onThinkingChange(!thinking) },
                isDark = isDark
            )
            ModeChip(
                label = "Поиск",
                icon = Icons.Default.Search,
                selected = webSearch,
                onClick = { onWebSearchChange(!webSearch) },
                isDark = isDark
            )
            Spacer(Modifier.weight(1f))
            Text("Sora может ошибаться", color = muted, fontSize = 9.sp)
        }
    }
}

@Composable
private fun ModeChip(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    isDark: Boolean
) {
    val selectedBg = if (isDark) Color(0xFF26365E) else Color(0xFFE8EEFF)
    val idleBg = if (isDark) Color(0xFF24262D) else Color.White
    val foreground = if (selected) {
        if (isDark) Color(0xFFB6C5FF) else SoraBlue
    } else {
        if (isDark) DarkMuted else Color(0xFF5F6672)
    }
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(50),
        color = if (selected) selectedBg else idleBg,
        border = BorderStroke(
            1.dp,
            if (selected) {
                if (isDark) Color(0xFF3F548D) else Color(0xFFD8E1FF)
            } else {
                if (isDark) Color(0xFF3A3D46) else Color(0xFFE6E8EC)
            }
        ),
        tonalElevation = 0.dp
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(icon, null, tint = foreground, modifier = Modifier.size(14.dp))
            Spacer(Modifier.width(6.dp))
            Text(label, color = foreground, fontSize = 11.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal)
        }
    }
}

@Composable
private fun SettingsScreen(
    apiKeyRevision: Int,
    onKeySaved: () -> Unit,
    model: String,
    onModelChange: (String) -> Unit,
    isDark: Boolean,
    onDarkChange: (Boolean) -> Unit,
    onExport: () -> Unit,
    onDeleteAll: () -> Unit,
    onAbout: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val text = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted
    var apiKey by remember(apiKeyRevision) { mutableStateOf(SecureKeyStore.read(context).orEmpty()) }
    var visible by remember { mutableStateOf(false) }
    var modelMenu by remember { mutableStateOf(false) }
    var saved by remember { mutableStateOf(false) }

    Column(
        modifier = modifier.fillMaxSize().padding(horizontal = 18.dp, vertical = 17.dp)
    ) {
        Text("Аккаунт и подключение", color = text, fontWeight = FontWeight.Bold, fontSize = 18.sp)
        Spacer(Modifier.height(6.dp))
        Text(
            "Sora подключается к API DeepSeek напрямую. API-ключ хранится на этом устройстве в зашифрованном виде.",
            color = muted,
            fontSize = 13.sp,
            lineHeight = 19.sp
        )
        Spacer(Modifier.height(15.dp))
        OutlinedTextField(
            value = apiKey,
            onValueChange = { apiKey = it; saved = false },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            label = { Text("DeepSeek API key") },
            placeholder = { Text("sk-…") },
            visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
            trailingIcon = {
                IconButton(onClick = { visible = !visible }) {
                    Icon(
                        if (visible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                        contentDescription = "Показать или скрыть ключ"
                    )
                }
            },
            shape = RoundedCornerShape(14.dp)
        )
        Spacer(Modifier.height(8.dp))
        Button(
            onClick = {
                SecureKeyStore.save(context, apiKey)
                saved = true
                onKeySaved()
                Toast.makeText(context, if (apiKey.isBlank()) "API-ключ удалён" else "Ключ сохранён на устройстве", Toast.LENGTH_SHORT).show()
            },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(13.dp)
        ) {
            Icon(Icons.Default.Check, null)
            Spacer(Modifier.width(8.dp))
            Text("Сохранить ключ")
        }
        Spacer(Modifier.height(8.dp))
        Text(
            "Ключ можно создать в кабинете platform.deepseek.com. Использование API оплачивается отдельно по тарифам провайдера.",
            color = muted,
            fontSize = 12.sp,
            lineHeight = 18.sp
        )
        Spacer(Modifier.height(24.dp))
        Divider(color = if (isDark) Color(0xFF293242) else Color(0xFFE3E8F0))
        Spacer(Modifier.height(17.dp))
        Text("Модель", color = text, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        Spacer(Modifier.height(9.dp))
        Box {
            OutlinedButton(
                onClick = { modelMenu = true },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(13.dp)
            ) {
                Text(if (model == "deepseek-v4-pro") "DeepSeek V4 Pro" else "DeepSeek Flash", modifier = Modifier.weight(1f))
                Icon(Icons.Default.MoreHoriz, null)
            }
            DropdownMenu(expanded = modelMenu, onDismissRequest = { modelMenu = false }) {
                DropdownMenuItem(
                    text = { Text("DeepSeek Flash — основной") },
                    onClick = { onModelChange("deepseek-flash"); modelMenu = false }
                )
                DropdownMenuItem(
                    text = { Text("DeepSeek V4 Pro — расширенная") },
                    onClick = { onModelChange("deepseek-v4-pro"); modelMenu = false }
                )
            }
        }
        Spacer(Modifier.height(20.dp))
        Divider(color = if (isDark) Color(0xFF293242) else Color(0xFFE3E8F0))
        Spacer(Modifier.height(17.dp))
        Text("Внешний вид", color = text, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Тёмная тема", modifier = Modifier.weight(1f), color = text, fontSize = 14.sp)
            Switch(checked = isDark, onCheckedChange = onDarkChange)
        }
        Divider(color = if (isDark) Color(0xFF293242) else Color(0xFFE3E8F0))
        Spacer(Modifier.height(14.dp))
        Text("Данные и приложение", color = text, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        SettingsAction(Icons.Default.Archive, "Экспортировать историю", muted, onExport)
        SettingsAction(Icons.Default.Delete, "Удалить все диалоги", Color(0xFFE46B75), onDeleteAll)
        SettingsAction(Icons.Default.Info, "О приложении Sora", muted, onAbout)
        Spacer(Modifier.height(10.dp))
        Text(
            "Sora — самостоятельный клиент. Он не является официальным приложением DeepSeek.",
            color = muted,
            fontSize = 11.sp,
            lineHeight = 16.sp
        )
    }
}

@Composable
private fun SettingsAction(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    tint: Color,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(11.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 13.dp, horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = tint, modifier = Modifier.size(19.dp))
        Spacer(Modifier.width(12.dp))
        Text(label, color = tint, fontSize = 14.sp)
    }
}

@Composable
private fun AboutScreen(
    isDark: Boolean,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val text = if (isDark) DarkText else LightText
    val muted = if (isDark) DarkMuted else LightMuted
    Column(
        modifier = modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        SoraLogo(size = 88.dp)
        Spacer(Modifier.height(18.dp))
        Text("Sora", color = text, fontWeight = FontWeight.Bold, fontSize = 27.sp)
        Text("AI assistant", color = SoraBlue, fontSize = 14.sp)
        Spacer(Modifier.height(22.dp))
        Text(
            "Личный AI-помощник с чатом, глубоким рассуждением, веб-поиском и анализом файлов.",
            color = muted,
            fontSize = 14.sp,
            lineHeight = 21.sp
        )
        Spacer(Modifier.height(18.dp))
        Text("Версия 1.0.0", color = muted, fontSize = 12.sp)
        Spacer(Modifier.height(22.dp))
        OutlinedButton(onClick = onBack, shape = RoundedCornerShape(12.dp)) {
            Text("Назад")
        }
    }
}

@Composable
private fun SoraLogo(size: androidx.compose.ui.unit.Dp) {
    androidx.compose.foundation.Image(
        painter = painterResource(id = R.drawable.ic_sora_whale),
        contentDescription = "Логотип Sora — хвост кита",
        modifier = Modifier.size(size)
    )
}
