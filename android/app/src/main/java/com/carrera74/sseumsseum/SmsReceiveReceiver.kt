package com.carrera74.sseumsseum

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony

class SmsReceiveReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

        val configStore = AppConfigStore(context)
        if (!configStore.isConnected()) return

        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        if (messages.isEmpty()) return

        val rawText = messages.joinToString(separator = "") { it.displayMessageBody ?: it.messageBody ?: "" }.trim()
        val sender = messages.firstOrNull()?.displayOriginatingAddress
        val decision = SmsFilter.evaluate(rawText, sender, configStore.filterRules)
        if (!decision.shouldForward) {
            if (decision.loggable) {
                DeliveryLogStore(context).addFiltered(sender, rawText, decision.reason)
            } else {
                DeliveryLogStore(context).addIgnored(decision.reason)
            }
            return
        }

        val receivedAt = messages.minOfOrNull { it.timestampMillis } ?: System.currentTimeMillis()
        PendingMessageStore(context).enqueue(rawText, sender, receivedAt)
        DeliveryLogStore(context).addQueued(sender, rawText)
        SyncJobScheduler.schedule(context)
    }
}
