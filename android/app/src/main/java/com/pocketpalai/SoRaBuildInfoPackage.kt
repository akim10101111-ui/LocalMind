package com.pocketpal

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.uimanager.ViewManager

/**
 * Exposes the actual Android build type to JS. The APK updater serves a
 * debug-signed APK, so production / RuStore builds must never offer it as an
 * in-place update (Android rejects a different signing certificate).
 */
class SoRaBuildInfoModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "SoRaBuildInfo"

  override fun getConstants(): MutableMap<String, Any> =
    mutableMapOf("isDebugBuild" to BuildConfig.DEBUG)
}

class SoRaBuildInfoPackage : ReactPackage {
  override fun createNativeModules(
    reactContext: ReactApplicationContext,
  ): List<NativeModule> = listOf(SoRaBuildInfoModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
