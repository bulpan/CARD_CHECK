package com.carrera74.sseumsseum

data class PendingMessage(
    val id: String,
    val rawText: String,
    val sender: String?,
    val receivedAt: Long,
    val amount: Int?
)
