package com.carrera74.sseumsseum

import android.app.job.JobParameters
import android.app.job.JobService

class SyncJobService : JobService() {
    private var worker: Thread? = null

    override fun onStartJob(params: JobParameters): Boolean {
        worker = Thread {
            val messageStore = PendingMessageStore(this)
            val logStore = DeliveryLogStore(this)
            val configStore = AppConfigStore(this)
            if (!configStore.isConnected()) {
                jobFinished(params, false)
                return@Thread
            }

            val client = IngestClient(configStore)
            val sentIds = mutableSetOf<String>()
            var shouldRetry = false

            for (message in messageStore.load().take(20)) {
                try {
                    val result = client.send(message)
                    sentIds.add(message.id)
                    logStore.addSent(message, result)
                    if (!result.duplicate) {
                        NotificationHelper.showPaymentSynced(this, message, result)
                    }
                } catch (error: Throwable) {
                    logStore.addFailed(message, error.message ?: "전송 실패")
                    shouldRetry = true
                    break
                }
            }

            messageStore.remove(sentIds)
            jobFinished(params, shouldRetry || messageStore.count() > 0)
        }.also { it.start() }

        return true
    }

    override fun onStopJob(params: JobParameters): Boolean {
        worker?.interrupt()
        return true
    }
}
