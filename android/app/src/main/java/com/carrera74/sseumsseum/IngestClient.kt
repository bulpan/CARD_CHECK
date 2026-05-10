package com.carrera74.sseumsseum

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

data class IngestResult(
    val duplicate: Boolean,
    val cardName: String?,
    val monthlyTotal: Int?,
    val remainingLimit: Int?
)

class IngestClient(private val configStore: AppConfigStore) {
    fun send(message: PendingMessage): IngestResult {
        val token = configStore.token ?: throw IOException("Android 앱 연결이 필요합니다.")
        val connection = (URL(configStore.ingestUrl).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 12_000
            readTimeout = 12_000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            setRequestProperty("Accept", "application/json")
        }

        val body = JSONObject().put("raw_text", message.rawText).toString().toByteArray(Charsets.UTF_8)
        connection.outputStream.use { it.write(body) }

        val responseCode = connection.responseCode
        val responseText = if (responseCode in 200..299) {
            connection.inputStream.bufferedReader().use { it.readText() }
        } else {
            connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
        }
        connection.disconnect()

        if (responseCode !in 200..299) {
            throw IOException("서버 전송 실패: $responseCode $responseText")
        }

        val json = JSONObject(responseText)
        val billing = json.optJSONObject("billing")
        return IngestResult(
            duplicate = json.optBoolean("duplicate", false),
            cardName = billing?.optString("card_name")?.ifBlank { null },
            monthlyTotal = if (billing?.has("monthly_total") == true) billing.optInt("monthly_total") else null,
            remainingLimit = if (billing?.has("remaining_limit") == true) billing.optInt("remaining_limit") else null
        )
    }
}
