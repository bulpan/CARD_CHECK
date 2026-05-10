package com.carrera74.sseumsseum

object AppConfig {
    const val DEFAULT_BASE_URL = "https://card.carrera74.com"
    const val DEFAULT_WEB_URL = "$DEFAULT_BASE_URL/app"
    const val DEFAULT_INGEST_URL = "$DEFAULT_BASE_URL/api/ingest"

    fun isAllowedWebUrl(url: String): Boolean {
        return url.startsWith(DEFAULT_BASE_URL)
    }
}
