package com.carrera74.sseumsseum

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class DeliveryLogEntry(
    val type: String,
    val title: String,
    val detail: String,
    val sender: String?,
    val createdAt: Long
)

class DeliveryLogStore(context: Context) {
    private val prefs = context.getSharedPreferences("sseum_sseum_delivery_logs", Context.MODE_PRIVATE)

    @Synchronized
    fun addFiltered(sender: String?, rawText: String, reason: String) {
        add(
            type = "filtered",
            title = "필터 제외",
            detail = "$reason · ${preview(rawText)}",
            sender = sender
        )
    }

    @Synchronized
    fun addIgnored(reason: String) {
        add(
            type = "ignored",
            title = "문자 감지됨",
            detail = "$reason · 카드 승인 문자 조건과 맞지 않아 전송하지 않았습니다.",
            sender = null
        )
    }

    @Synchronized
    fun addQueued(sender: String?, rawText: String) {
        add(
            type = "queued",
            title = "전송 대기",
            detail = preview(rawText),
            sender = sender
        )
    }

    @Synchronized
    fun addSent(message: PendingMessage, result: IngestResult) {
        val amount = message.amount?.let { "%,d원".format(it) } ?: "결제 문자"
        val target = result.cardName ?: "예산 항목"
        val usage = result.monthlyTotal?.let { " · 누적 ${"%,d원".format(it)}" }.orEmpty()
        add(
            type = "sent",
            title = "전송 완료",
            detail = "$target · $amount$usage",
            sender = message.sender
        )
    }

    @Synchronized
    fun addFailed(message: PendingMessage, reason: String) {
        add(
            type = "failed",
            title = "전송 실패",
            detail = "${reason.take(80)} · ${preview(message.rawText)}",
            sender = message.sender
        )
    }

    @Synchronized
    fun load(limit: Int = 30): List<DeliveryLogEntry> {
        val array = readArray()
        val logs = mutableListOf<DeliveryLogEntry>()
        for (index in 0 until array.length()) {
            val item = array.optJSONObject(index) ?: continue
            logs.add(
                DeliveryLogEntry(
                    type = item.optString("type"),
                    title = item.optString("title"),
                    detail = item.optString("detail"),
                    sender = item.optString("sender").ifBlank { null },
                    createdAt = item.optLong("created_at")
                )
            )
        }
        return logs.sortedByDescending { it.createdAt }.take(limit)
    }

    @Synchronized
    fun clear() {
        prefs.edit().putString("logs", "[]").apply()
    }

    private fun add(type: String, title: String, detail: String, sender: String?) {
        val logs = JSONArray()
        logs.put(
            JSONObject()
                .put("type", type)
                .put("title", title)
                .put("detail", detail)
                .put("sender", sender)
                .put("created_at", System.currentTimeMillis())
        )
        load(29).forEach { entry ->
            logs.put(
                JSONObject()
                    .put("type", entry.type)
                    .put("title", entry.title)
                    .put("detail", entry.detail)
                    .put("sender", entry.sender)
                    .put("created_at", entry.createdAt)
            )
        }
        prefs.edit().putString("logs", logs.toString()).apply()
    }

    private fun readArray(): JSONArray {
        val raw = prefs.getString("logs", "[]") ?: "[]"
        return runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
    }

    private fun preview(rawText: String): String {
        return rawText.replace(Regex("""\s+"""), " ").trim().take(70)
    }
}
