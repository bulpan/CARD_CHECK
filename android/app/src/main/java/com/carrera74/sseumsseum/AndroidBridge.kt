package com.carrera74.sseumsseum

import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

class AndroidBridge(
    private val activity: MainActivity,
    private val store: AppConfigStore
) {
    @JavascriptInterface
    fun connect(payload: String) {
        try {
            val json = JSONObject(payload)
            val token = json.optString("token").trim()
            val ingestUrl = json.optString("ingest_url", AppConfig.DEFAULT_INGEST_URL).trim()
            val webUrl = json.optString("web_url", AppConfig.DEFAULT_WEB_URL).trim()
            if (token.isBlank()) error("token is empty")

            val keywords = mutableSetOf<String>()
            val senderFilters = mutableSetOf<String>()
            val includeKeywords = mutableSetOf<String>()
            val excludeKeywords = mutableSetOf<String>()
            val filter = json.optJSONObject("sms_filter")
            addJsonArrayToSet(filter?.optJSONArray("user_keywords"), keywords)
            addJsonArrayToSet(filter?.optJSONArray("sender_filters"), senderFilters)
            addJsonArrayToSet(filter?.optJSONArray("financial_keywords"), includeKeywords)
            addJsonArrayToSet(filter?.optJSONArray("user_keywords"), includeKeywords)
            addJsonArrayToSet(filter?.optJSONArray("blocked_keywords"), excludeKeywords)

            store.saveConnection(
                token = token,
                ingestUrl = ingestUrl.ifBlank { AppConfig.DEFAULT_INGEST_URL },
                webUrl = webUrl.ifBlank { AppConfig.DEFAULT_WEB_URL },
                userKeywords = keywords,
                senderFilters = senderFilters,
                includeKeywords = includeKeywords.ifEmpty { SmsFilter.defaultIncludeKeywords() },
                excludeKeywords = excludeKeywords.ifEmpty { SmsFilter.defaultExcludeKeywords() }
            )
            activity.onAndroidConnected()
        } catch (error: Throwable) {
            activity.onAndroidConnectFailed(error.message ?: "Android 연결 정보를 저장하지 못했어요.")
        }
    }

    @JavascriptInterface
    fun getStatus(): String {
        return JSONObject()
            .put("connected", store.isConnected())
            .put("connected_at", store.connectedAt)
            .toString()
    }

    private fun addJsonArrayToSet(array: JSONArray?, target: MutableSet<String>) {
        if (array == null) return
        for (index in 0 until array.length()) {
            val value = array.optString(index).trim()
            if (value.isNotBlank()) target.add(value)
        }
    }
}
