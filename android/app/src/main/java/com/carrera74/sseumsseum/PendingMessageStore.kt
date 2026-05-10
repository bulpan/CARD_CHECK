package com.carrera74.sseumsseum

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

class PendingMessageStore(context: Context) {
    private val prefs = context.getSharedPreferences("sseum_sseum_pending_messages", Context.MODE_PRIVATE)

    @Synchronized
    fun enqueue(rawText: String, sender: String?, receivedAt: Long) {
        val array = readArray()
        array.put(
            JSONObject()
                .put("id", UUID.randomUUID().toString())
                .put("raw_text", rawText)
                .put("sender", sender)
                .put("received_at", receivedAt)
                .put("amount", SmsFilter.parseAmount(rawText))
        )
        prefs.edit().putString("messages", array.toString()).apply()
    }

    @Synchronized
    fun load(): List<PendingMessage> {
        val array = readArray()
        val messages = mutableListOf<PendingMessage>()
        for (index in 0 until array.length()) {
            val item = array.optJSONObject(index) ?: continue
            messages.add(
                PendingMessage(
                    id = item.optString("id"),
                    rawText = item.optString("raw_text"),
                    sender = item.optString("sender").ifBlank { null },
                    receivedAt = item.optLong("received_at"),
                    amount = if (item.has("amount")) item.optInt("amount") else null
                )
            )
        }
        return messages.filter { it.id.isNotBlank() && it.rawText.isNotBlank() }
    }

    @Synchronized
    fun remove(ids: Set<String>) {
        if (ids.isEmpty()) return
        val kept = JSONArray()
        load()
            .filterNot { ids.contains(it.id) }
            .forEach { message ->
                kept.put(
                    JSONObject()
                        .put("id", message.id)
                        .put("raw_text", message.rawText)
                        .put("sender", message.sender)
                        .put("received_at", message.receivedAt)
                        .put("amount", message.amount)
                )
            }
        prefs.edit().putString("messages", kept.toString()).apply()
    }

    @Synchronized
    fun count(): Int {
        return readArray().length()
    }

    private fun readArray(): JSONArray {
        val raw = prefs.getString("messages", "[]") ?: "[]"
        return runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
    }
}
