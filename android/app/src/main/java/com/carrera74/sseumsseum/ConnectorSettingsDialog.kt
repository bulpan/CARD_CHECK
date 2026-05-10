package com.carrera74.sseumsseum

import android.Manifest
import android.app.Dialog
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.text.InputType
import android.view.Gravity
import android.view.ViewGroup
import android.view.Window
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class ConnectorSettingsDialog(
    private val activity: MainActivity,
    private val store: AppConfigStore,
    private val onChanged: () -> Unit
) : Dialog(activity) {
    private lateinit var senderInput: EditText
    private lateinit var includeInput: EditText
    private lateinit var excludeInput: EditText
    private lateinit var sampleSenderInput: EditText
    private lateinit var sampleTextInput: EditText
    private lateinit var testResult: TextView
    private lateinit var logsContainer: LinearLayout

    override fun show() {
        requestWindowFeature(Window.FEATURE_NO_TITLE)
        setContentView(buildContent())
        super.show()
        window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        window?.setBackgroundDrawable(roundedDrawable(Color.WHITE, 0, Color.TRANSPARENT, 0))
    }

    private fun buildContent(): ScrollView {
        val scroll = ScrollView(context).apply {
            setBackgroundColor(Color.rgb(247, 250, 248))
            isFillViewport = true
        }
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(22), dp(20), dp(28))
        }

        root.addView(titleBlock())
        root.addView(setupFlowCard())
        root.addView(statusCard())
        root.addView(filterCard())
        root.addView(testCard())
        root.addView(logCard())
        root.addView(actionRow())
        scroll.addView(root, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        return scroll
    }

    private fun titleBlock(): LinearLayout {
        val block = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }
        block.addView(text("SMS 커넥터 설정", 24f, Color.rgb(24, 34, 32), true))
        block.addView(text("카드 승인 문자만 전송되도록 발신자와 문구 조건을 직접 관리합니다.", 13f, Color.rgb(89, 105, 100), false).apply {
            setPadding(0, dp(8), 0, dp(18))
        })
        return block
    }

    private fun setupFlowCard(): LinearLayout {
        val connected = store.isConnected()
        val permissionsReady = hasSmsPermission() && hasNotificationPermission()
        val rules = store.filterRules
        val hasFilters = rules.senderFilters.isNotEmpty() ||
            rules.includeKeywords.isNotEmpty() ||
            rules.excludeKeywords.isNotEmpty()

        return card().apply {
            addView(sectionTitle("설정 순서"))
            addView(stepRow("1", "계정 연결", "웹에서 로그인한 뒤 설정 탭의 Android 앱 연결을 눌러 전송 키를 저장합니다.", connected))
            addView(stepRow("2", "문자·알림 권한", "승인 문자를 받기 위한 최소 권한만 허용합니다. 전체 문자함은 읽지 않습니다.", permissionsReady))
            addView(stepRow("3", "필터 확인", "카드사 발신자, 포함 문구, 제외 문구로 승인 문자만 골라냅니다.", hasFilters))
            addView(stepRow("4", "기록 점검", "전송·차단·실패 기록을 앱 안에서 바로 확인합니다.", DeliveryLogStore(context).load(1).isNotEmpty()))
        }
    }

    private fun statusCard(): LinearLayout {
        return card().apply {
            addView(sectionTitle("연결 상태"))
            addView(infoRow("계정 전송 키", if (store.isConnected()) "저장됨" else "연결 필요"))
            addView(infoRow("문자 권한", if (hasSmsPermission()) "허용됨" else "필요"))
            addView(infoRow("알림 권한", if (hasNotificationPermission()) "허용됨" else "필요"))
            addView(text("전송 키는 앱 내부에만 저장되며 화면에는 표시하지 않습니다.", 12f, Color.rgb(101, 115, 110), false).apply {
                setPadding(0, dp(10), 0, 0)
            })
        }
    }

    private fun stepRow(number: String, title: String, description: String, done: Boolean): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.TOP
            setPadding(0, dp(9), 0, dp(4))
        }

        val mark = TextView(context).apply {
            text = if (done) "✓" else number
            textSize = 12f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setTextColor(if (done) Color.WHITE else Color.rgb(35, 98, 87))
            background = roundedDrawable(
                if (done) Color.rgb(35, 98, 87) else Color.rgb(232, 247, 241),
                dp(14),
                Color.rgb(196, 225, 213),
                dp(1)
            )
        }

        val copy = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }
        copy.addView(text(title, 13f, Color.rgb(33, 46, 43), true))
        copy.addView(text(description, 12f, Color.rgb(101, 115, 110), false).apply {
            setPadding(0, dp(3), 0, 0)
        })

        row.addView(mark, LinearLayout.LayoutParams(dp(28), dp(28)).apply {
            marginEnd = dp(10)
        })
        row.addView(copy, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        return row
    }

    private fun filterCard(): LinearLayout {
        val rules = store.filterRules
        return card().apply {
            addView(sectionTitle("필터 조건"))
            addView(label("허용 발신자"))
            senderInput = editText(joinRules(rules.senderFilters), "예: 1544-7000, 1588-0000, 신한카드")
            addView(senderInput)
            addView(hint("비워두면 발신자 제한 없이 문구 조건으로만 판단합니다. 공개 배포 전에는 카드사 발신자를 넣는 구성이 가장 안전합니다."))

            addView(label("포함 문구"))
            includeInput = editText(joinRules(rules.includeKeywords), "예: 승인, 이용, 일시불, 신한(566)")
            addView(includeInput)

            addView(label("제외 문구"))
            excludeInput = editText(joinRules(rules.excludeKeywords), "예: 인증번호, OTP, 로그인, 본인확인")
            addView(excludeInput)
            addView(hint("제외 문구가 먼저 적용됩니다. 인증번호와 보안 문자는 서버로 보내지 않습니다."))
        }
    }

    private fun testCard(): LinearLayout {
        return card().apply {
            addView(sectionTitle("예시 문자 테스트"))
            addView(label("예시 발신자"))
            sampleSenderInput = editText("", "예: 1544-7000")
            addView(sampleSenderInput)
            addView(label("예시 문자"))
            sampleTextInput = editText("", "예: 신한카드(566) 승인 12,000원 05/04 12:30")
            sampleTextInput.minLines = 3
            sampleTextInput.gravity = Gravity.TOP
            addView(sampleTextInput)
            val testButton = pill("필터 테스트", true).apply {
                setOnClickListener { runFilterTest() }
            }
            addView(testButton, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)).apply {
                topMargin = dp(12)
            })
            testResult = text("예시 문자를 넣으면 전송 여부를 먼저 확인할 수 있습니다.", 13f, Color.rgb(89, 105, 100), false).apply {
                setPadding(0, dp(12), 0, 0)
            }
            addView(testResult)
        }
    }

    private fun logCard(): LinearLayout {
        return card().apply {
            addView(sectionTitle("최근 전송 기록"))
            logsContainer = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
            }
            addView(logsContainer)
            renderLogs()
        }
    }

    private fun actionRow(): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(4), 0, 0)
        }

        val close = pill("닫기", false).apply { setOnClickListener { dismiss() } }
        val clearLogs = pill("로그 비우기", false).apply {
            setOnClickListener {
                DeliveryLogStore(context).clear()
                renderLogs()
            }
        }
        val save = pill("저장", true).apply { setOnClickListener { saveFilters() } }

        row.addView(close, LinearLayout.LayoutParams(0, dp(44), 1f).apply { marginEnd = dp(8) })
        row.addView(clearLogs, LinearLayout.LayoutParams(0, dp(44), 1f).apply { marginEnd = dp(8) })
        row.addView(save, LinearLayout.LayoutParams(0, dp(44), 1f))
        return row
    }

    private fun saveFilters() {
        store.saveFilters(
            senderFilters = parseRules(senderInput.text.toString()),
            includeKeywords = parseRules(includeInput.text.toString()),
            excludeKeywords = parseRules(excludeInput.text.toString())
        )
        onChanged()
        Toast.makeText(context, "SMS 필터 설정을 저장했어요.", Toast.LENGTH_SHORT).show()
        dismiss()
    }

    private fun runFilterTest() {
        val rules = SmsFilterRules(
            senderFilters = parseRules(senderInput.text.toString()),
            includeKeywords = parseRules(includeInput.text.toString()),
            excludeKeywords = parseRules(excludeInput.text.toString())
        )
        val decision = SmsFilter.evaluate(
            rawText = sampleTextInput.text.toString(),
            sender = sampleSenderInput.text.toString(),
            rules = rules
        )
        val color = if (decision.shouldForward) Color.rgb(35, 98, 87) else Color.rgb(166, 79, 58)
        testResult.setTextColor(color)
        testResult.text = if (decision.shouldForward) {
            "전송 대상입니다. ${decision.reason}"
        } else {
            "전송하지 않습니다. ${decision.reason}"
        }
    }

    private fun renderLogs() {
        if (!::logsContainer.isInitialized) return
        logsContainer.removeAllViews()
        val logs = DeliveryLogStore(context).load(8)
        if (logs.isEmpty()) {
            logsContainer.addView(hint("아직 전송 기록이 없습니다."))
            return
        }
        logs.forEach { entry ->
            logsContainer.addView(logRow(entry))
        }
    }

    private fun logRow(entry: DeliveryLogEntry): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), dp(11), dp(12), dp(11))
            background = roundedDrawable(Color.rgb(250, 252, 251), dp(10), Color.rgb(226, 233, 230), dp(1))
        }
        row.addView(text("${entry.title} · ${formatTime(entry.createdAt)}", 13f, statusColor(entry.type), true))
        row.addView(text(entry.detail, 12f, Color.rgb(86, 100, 95), false).apply {
            setPadding(0, dp(5), 0, 0)
        })
        row.layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            bottomMargin = dp(8)
        }
        return row
    }

    private fun statusColor(type: String): Int {
        return when (type) {
            "sent" -> Color.rgb(35, 98, 87)
            "failed" -> Color.rgb(166, 79, 58)
            "filtered" -> Color.rgb(122, 97, 62)
            "ignored" -> Color.rgb(96, 108, 104)
            else -> Color.rgb(74, 88, 83)
        }
    }

    private fun infoRow(label: String, value: String): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(8), 0, 0)
        }
        row.addView(text(label, 13f, Color.rgb(97, 109, 105), false), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(text(value, 13f, Color.rgb(32, 74, 66), true))
        return row
    }

    private fun card(): LinearLayout {
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(16))
            background = roundedDrawable(Color.WHITE, dp(16), Color.rgb(224, 233, 229), dp(1))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                bottomMargin = dp(14)
            }
        }
    }

    private fun sectionTitle(value: String): TextView {
        return text(value, 16f, Color.rgb(24, 34, 32), true).apply {
            setPadding(0, 0, 0, dp(10))
        }
    }

    private fun label(value: String): TextView {
        return text(value, 13f, Color.rgb(36, 51, 47), true).apply {
            setPadding(0, dp(12), 0, dp(7))
        }
    }

    private fun hint(value: String): TextView {
        return text(value, 12f, Color.rgb(111, 124, 119), false).apply {
            setPadding(0, dp(7), 0, 0)
        }
    }

    private fun editText(value: String, placeholder: String): EditText {
        return EditText(context).apply {
            setText(value)
            hint = placeholder
            textSize = 14f
            setSingleLine(false)
            minLines = 1
            maxLines = 4
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE
            setTextColor(Color.rgb(24, 34, 32))
            setHintTextColor(Color.rgb(151, 164, 159))
            setPadding(dp(13), dp(11), dp(13), dp(11))
            background = roundedDrawable(Color.rgb(250, 252, 251), dp(12), Color.rgb(209, 222, 216), dp(1))
        }
    }

    private fun pill(value: String, primary: Boolean): TextView {
        return TextView(context).apply {
            text = value
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setTextColor(if (primary) Color.WHITE else Color.rgb(35, 98, 87))
            background = if (primary) {
                roundedDrawable(Color.rgb(35, 98, 87), dp(14), Color.TRANSPARENT, 0)
            } else {
                roundedDrawable(Color.rgb(235, 247, 242), dp(14), Color.rgb(196, 225, 213), dp(1))
            }
        }
    }

    private fun text(value: String, size: Float, color: Int, bold: Boolean): TextView {
        return TextView(context).apply {
            text = value
            textSize = size
            setTextColor(color)
            if (bold) typeface = Typeface.DEFAULT_BOLD
            includeFontPadding = true
        }
    }

    private fun parseRules(value: String): Set<String> {
        return value
            .split(",", "\n")
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .toSet()
    }

    private fun joinRules(values: Set<String>): String {
        return values.joinToString(", ")
    }

    private fun hasSmsPermission(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
            context.checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasNotificationPermission(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    }

    private fun formatTime(value: Long): String {
        return SimpleDateFormat("M.d HH:mm", Locale.KOREA).format(Date(value))
    }

    private fun dp(value: Int): Int {
        return (value * context.resources.displayMetrics.density).toInt()
    }

    private fun roundedDrawable(fillColor: Int, radius: Int, strokeColor: Int, strokeWidth: Int): GradientDrawable {
        return GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = radius.toFloat()
            setColor(fillColor)
            if (strokeWidth > 0) setStroke(strokeWidth, strokeColor)
        }
    }
}
