package com.carrera74.sseumsseum

data class SmsFilterRules(
    val senderFilters: Set<String>,
    val includeKeywords: Set<String>,
    val excludeKeywords: Set<String>
)

data class SmsFilterDecision(
    val shouldForward: Boolean,
    val reason: String,
    val loggable: Boolean
)

object SmsFilter {
    private val moneyPattern = Regex("""(?:\d{1,3}(?:,\d{3})+|\d{4,}|\d{1,3})\s*원""")
    private val defaultFinancialWords = setOf(
        "카드", "승인", "이용", "결제", "일시불", "체크", "취소", "매출", "잔액", "누적",
        "신한", "삼성", "현대", "국민", "롯데", "우리", "하나", "농협", "비씨", "BC", "KB", "토스", "카카오뱅크"
    )
    private val blockedWords = setOf("인증번호", "인증코드", "본인확인", "보안코드", "OTP", "일회용", "로그인")

    fun defaultIncludeKeywords(): Set<String> = defaultFinancialWords

    fun defaultExcludeKeywords(): Set<String> = blockedWords

    fun shouldForward(rawText: String, sender: String?, rules: SmsFilterRules): Boolean {
        return evaluate(rawText, sender, rules).shouldForward
    }

    fun evaluate(rawText: String, sender: String?, rules: SmsFilterRules): SmsFilterDecision {
        val text = rawText.replace(Regex("""\s+"""), " ").trim()
        val normalizedSender = sender.orEmpty().trim()
        if (text.isBlank()) return SmsFilterDecision(false, "빈 문자", false)

        if (rules.excludeKeywords.matchesAny(text)) {
            return SmsFilterDecision(false, "제외 문구와 일치", false)
        }

        val hasMoney = moneyPattern.containsMatchIn(text)
        if (!hasMoney) return SmsFilterDecision(false, "금액 패턴 없음", false)

        val senderAllowed = rules.senderFilters.isEmpty() || rules.senderFilters.any { filter ->
            normalizedSender.contains(filter, ignoreCase = true)
        }
        if (!senderAllowed) return SmsFilterDecision(false, "허용 발신자 아님", true)

        val keywordMatched = rules.includeKeywords.matchesAny(text)
        if (!keywordMatched) return SmsFilterDecision(false, "포함 문구 없음", true)

        return SmsFilterDecision(true, "전송 조건 일치", true)
    }

    fun parseAmount(rawText: String): Int? {
        val match = moneyPattern.find(rawText) ?: return null
        val digits = match.value.filter { it.isDigit() }
        return digits.toIntOrNull()
    }

    private fun Set<String>.matchesAny(text: String): Boolean {
        return any { keyword -> keyword.isNotBlank() && text.contains(keyword, ignoreCase = true) }
    }
}
