package com.carrera74.sseumsseum

import android.content.Context

class AppConfigStore(context: Context) {
    private val prefs = context.getSharedPreferences("sseum_sseum_config", Context.MODE_PRIVATE)

    val token: String?
        get() = prefs.getString("token", null)

    val ingestUrl: String
        get() = prefs.getString("ingest_url", AppConfig.DEFAULT_INGEST_URL) ?: AppConfig.DEFAULT_INGEST_URL

    val webUrl: String
        get() = prefs.getString("web_url", AppConfig.DEFAULT_WEB_URL) ?: AppConfig.DEFAULT_WEB_URL

    val connectedAt: Long
        get() = prefs.getLong("connected_at", 0L)

    val userKeywords: Set<String>
        get() = copyStringSet("user_keywords", emptySet())

    val senderFilters: Set<String>
        get() = copyStringSet("sender_filters", emptySet())

    val includeKeywords: Set<String>
        get() = copyStringSet("include_keywords", SmsFilter.defaultIncludeKeywords())

    val excludeKeywords: Set<String>
        get() = copyStringSet("exclude_keywords", SmsFilter.defaultExcludeKeywords())

    val filterRules: SmsFilterRules
        get() = SmsFilterRules(
            senderFilters = senderFilters,
            includeKeywords = includeKeywords.ifEmpty { userKeywords.ifEmpty { SmsFilter.defaultIncludeKeywords() } },
            excludeKeywords = excludeKeywords.ifEmpty { SmsFilter.defaultExcludeKeywords() }
        )

    fun isConnected(): Boolean {
        return !token.isNullOrBlank()
    }

    fun saveConnection(
        token: String,
        ingestUrl: String,
        webUrl: String,
        userKeywords: Set<String>,
        senderFilters: Set<String> = this.senderFilters,
        includeKeywords: Set<String> = userKeywords.ifEmpty { SmsFilter.defaultIncludeKeywords() },
        excludeKeywords: Set<String> = SmsFilter.defaultExcludeKeywords()
    ) {
        prefs.edit()
            .putString("token", token)
            .putString("ingest_url", ingestUrl)
            .putString("web_url", webUrl)
            .putLong("connected_at", System.currentTimeMillis())
            .putStringSet("user_keywords", userKeywords)
            .putStringSet("sender_filters", senderFilters.clean())
            .putStringSet("include_keywords", includeKeywords.clean())
            .putStringSet("exclude_keywords", excludeKeywords.clean())
            .apply()
    }

    fun saveFilters(senderFilters: Set<String>, includeKeywords: Set<String>, excludeKeywords: Set<String>) {
        prefs.edit()
            .putStringSet("sender_filters", senderFilters.clean())
            .putStringSet("include_keywords", includeKeywords.clean())
            .putStringSet("exclude_keywords", excludeKeywords.clean())
            .apply()
    }

    fun clearConnection() {
        prefs.edit().clear().apply()
    }

    private fun copyStringSet(key: String, fallback: Set<String>): Set<String> {
        return prefs.getStringSet(key, fallback)?.toSet() ?: fallback
    }

    private fun Set<String>.clean(): Set<String> {
        return map { it.trim() }.filter { it.isNotBlank() }.toSet()
    }
}
