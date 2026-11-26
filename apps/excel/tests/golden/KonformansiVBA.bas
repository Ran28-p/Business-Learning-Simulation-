Attribute VB_Name = "KonformansiVBA"
Option Explicit

' Dibuat otomatis oleh tests/generate-vba-conformance-bas.mjs — jangan diedit manual.
' Cara pakai: lihat tests/golden/README.md

Function K_a01() As Variant
    On Error GoTo Galat
    K_a01 = 7 \ 2
    Exit Function
Galat:
    K_a01 = "ERR " & Err.Number
End Function

Function K_a02() As Variant
    On Error GoTo Galat
    K_a02 = -7 \ 2
    Exit Function
Galat:
    K_a02 = "ERR " & Err.Number
End Function

Function K_a03() As Variant
    On Error GoTo Galat
    K_a03 = 7 \ -2
    Exit Function
Galat:
    K_a03 = "ERR " & Err.Number
End Function

Function K_a04() As Variant
    On Error GoTo Galat
    K_a04 = 7 Mod 3
    Exit Function
Galat:
    K_a04 = "ERR " & Err.Number
End Function

Function K_a05() As Variant
    On Error GoTo Galat
    K_a05 = -7 Mod 3
    Exit Function
Galat:
    K_a05 = "ERR " & Err.Number
End Function

Function K_a06() As Variant
    On Error GoTo Galat
    K_a06 = 7 Mod -3
    Exit Function
Galat:
    K_a06 = "ERR " & Err.Number
End Function

Function K_a07() As Variant
    On Error GoTo Galat
    K_a07 = 7.6 Mod 2
    Exit Function
Galat:
    K_a07 = "ERR " & Err.Number
End Function

Function K_a08() As Variant
    On Error GoTo Galat
    K_a08 = 2 ^ 10
    Exit Function
Galat:
    K_a08 = "ERR " & Err.Number
End Function

Function K_a09() As Variant
    On Error GoTo Galat
    K_a09 = 2 ^ 0.5
    Exit Function
Galat:
    K_a09 = "ERR " & Err.Number
End Function

Function K_a10() As Variant
    On Error GoTo Galat
    K_a10 = -2 ^ 2
    Exit Function
Galat:
    K_a10 = "ERR " & Err.Number
End Function

Function K_a11() As Variant
    On Error GoTo Galat
    K_a11 = 10 / 4
    Exit Function
Galat:
    K_a11 = "ERR " & Err.Number
End Function

Function K_a12() As Variant
    On Error GoTo Galat
    K_a12 = 1 / 3
    Exit Function
Galat:
    K_a12 = "ERR " & Err.Number
End Function

Function K_a13() As Variant
    On Error GoTo Galat
    K_a13 = 0.1 + 0.2
    Exit Function
Galat:
    K_a13 = "ERR " & Err.Number
End Function

Function K_a14() As Variant
    On Error GoTo Galat
    K_a14 = (0.1 + 0.2) = 0.3
    Exit Function
Galat:
    K_a14 = "ERR " & Err.Number
End Function

Function K_a15() As Variant
    On Error GoTo Galat
    K_a15 = 5 \ 0
    Exit Function
Galat:
    K_a15 = "ERR " & Err.Number
End Function

Function K_a16() As Variant
    On Error GoTo Galat
    K_a16 = 5 / 0
    Exit Function
Galat:
    K_a16 = "ERR " & Err.Number
End Function

Function K_a17() As Variant
    On Error GoTo Galat
    K_a17 = 5 Mod 0
    Exit Function
Galat:
    K_a17 = "ERR " & Err.Number
End Function

Function K_r01() As Variant
    On Error GoTo Galat
    K_r01 = Round(2.5)
    Exit Function
Galat:
    K_r01 = "ERR " & Err.Number
End Function

Function K_r02() As Variant
    On Error GoTo Galat
    K_r02 = Round(3.5)
    Exit Function
Galat:
    K_r02 = "ERR " & Err.Number
End Function

Function K_r03() As Variant
    On Error GoTo Galat
    K_r03 = Round(-2.5)
    Exit Function
Galat:
    K_r03 = "ERR " & Err.Number
End Function

Function K_r04() As Variant
    On Error GoTo Galat
    K_r04 = Round(0.5)
    Exit Function
Galat:
    K_r04 = "ERR " & Err.Number
End Function

Function K_r05() As Variant
    On Error GoTo Galat
    K_r05 = Round(1.5)
    Exit Function
Galat:
    K_r05 = "ERR " & Err.Number
End Function

Function K_r06() As Variant
    On Error GoTo Galat
    K_r06 = Round(2.675, 2)
    Exit Function
Galat:
    K_r06 = "ERR " & Err.Number
End Function

Function K_r07() As Variant
    On Error GoTo Galat
    K_r07 = Round(1.005, 2)
    Exit Function
Galat:
    K_r07 = "ERR " & Err.Number
End Function

Function K_r08() As Variant
    On Error GoTo Galat
    K_r08 = Round(12.5)
    Exit Function
Galat:
    K_r08 = "ERR " & Err.Number
End Function

Function K_r09() As Variant
    On Error GoTo Galat
    K_r09 = Round(1234.5678, -2)
    Exit Function
Galat:
    K_r09 = "ERR " & Err.Number
End Function

Function K_r10() As Variant
    On Error GoTo Galat
    K_r10 = CInt(2.5)
    Exit Function
Galat:
    K_r10 = "ERR " & Err.Number
End Function

Function K_r11() As Variant
    On Error GoTo Galat
    K_r11 = CInt(3.5)
    Exit Function
Galat:
    K_r11 = "ERR " & Err.Number
End Function

Function K_r12() As Variant
    On Error GoTo Galat
    K_r12 = CLng(-2.5)
    Exit Function
Galat:
    K_r12 = "ERR " & Err.Number
End Function

Function K_r13() As Variant
    On Error GoTo Galat
    K_r13 = Int(-2.5)
    Exit Function
Galat:
    K_r13 = "ERR " & Err.Number
End Function

Function K_r14() As Variant
    On Error GoTo Galat
    K_r14 = Fix(-2.5)
    Exit Function
Galat:
    K_r14 = "ERR " & Err.Number
End Function

Function K_r15() As Variant
    On Error GoTo Galat
    K_r15 = Int(2.9)
    Exit Function
Galat:
    K_r15 = "ERR " & Err.Number
End Function

Function K_r16() As Variant
    On Error GoTo Galat
    K_r16 = Sgn(-3)
    Exit Function
Galat:
    K_r16 = "ERR " & Err.Number
End Function

Function K_r17() As Variant
    On Error GoTo Galat
    K_r17 = Abs(-4.5)
    Exit Function
Galat:
    K_r17 = "ERR " & Err.Number
End Function

Function K_c01() As Variant
    On Error GoTo Galat
    K_c01 = CStr(1.5)
    Exit Function
Galat:
    K_c01 = "ERR " & Err.Number
End Function

Function K_c02() As Variant
    On Error GoTo Galat
    K_c02 = CStr(1234567.891)
    Exit Function
Galat:
    K_c02 = "ERR " & Err.Number
End Function

Function K_c03() As Variant
    On Error GoTo Galat
    K_c03 = CStr(0.00001)
    Exit Function
Galat:
    K_c03 = "ERR " & Err.Number
End Function

Function K_c04() As Variant
    On Error GoTo Galat
    K_c04 = CStr(1E15)
    Exit Function
Galat:
    K_c04 = "ERR " & Err.Number
End Function

Function K_c05() As Variant
    On Error GoTo Galat
    K_c05 = CStr(123456789012345)
    Exit Function
Galat:
    K_c05 = "ERR " & Err.Number
End Function

Function K_c06() As Variant
    On Error GoTo Galat
    K_c06 = CDbl("1,5")
    Exit Function
Galat:
    K_c06 = "ERR " & Err.Number
End Function

Function K_c07() As Variant
    On Error GoTo Galat
    K_c07 = CDbl("1.234,5")
    Exit Function
Galat:
    K_c07 = "ERR " & Err.Number
End Function

Function K_c08() As Variant
    On Error GoTo Galat
    K_c08 = CDbl("10.5")
    Exit Function
Galat:
    K_c08 = "ERR " & Err.Number
End Function

Function K_c09() As Variant
    On Error GoTo Galat
    K_c09 = CDbl("1.234")
    Exit Function
Galat:
    K_c09 = "ERR " & Err.Number
End Function

Function K_c10() As Variant
    On Error GoTo Galat
    K_c10 = CDbl("abc")
    Exit Function
Galat:
    K_c10 = "ERR " & Err.Number
End Function

Function K_c11() As Variant
    On Error GoTo Galat
    K_c11 = CInt("12abc")
    Exit Function
Galat:
    K_c11 = "ERR " & Err.Number
End Function

Function K_c12() As Variant
    On Error GoTo Galat
    K_c12 = CLng("")
    Exit Function
Galat:
    K_c12 = "ERR " & Err.Number
End Function

Function K_c13() As Variant
    On Error GoTo Galat
    K_c13 = Val("12abc")
    Exit Function
Galat:
    K_c13 = "ERR " & Err.Number
End Function

Function K_c14() As Variant
    On Error GoTo Galat
    K_c14 = Val("")
    Exit Function
Galat:
    K_c14 = "ERR " & Err.Number
End Function

Function K_c15() As Variant
    On Error GoTo Galat
    K_c15 = Val("&H10")
    Exit Function
Galat:
    K_c15 = "ERR " & Err.Number
End Function

Function K_c16() As Variant
    On Error GoTo Galat
    K_c16 = Val("1,5")
    Exit Function
Galat:
    K_c16 = "ERR " & Err.Number
End Function

Function K_c17() As Variant
    On Error GoTo Galat
    K_c17 = Val(" 3.5")
    Exit Function
Galat:
    K_c17 = "ERR " & Err.Number
End Function

Function K_c18() As Variant
    On Error GoTo Galat
    K_c18 = CBool("1")
    Exit Function
Galat:
    K_c18 = "ERR " & Err.Number
End Function

Function K_c19() As Variant
    On Error GoTo Galat
    K_c19 = CBool("abc")
    Exit Function
Galat:
    K_c19 = "ERR " & Err.Number
End Function

Function K_c20() As Variant
    On Error GoTo Galat
    K_c20 = CBool(0)
    Exit Function
Galat:
    K_c20 = "ERR " & Err.Number
End Function

Function K_c21() As Variant
    On Error GoTo Galat
    K_c21 = CBool("True")
    Exit Function
Galat:
    K_c21 = "ERR " & Err.Number
End Function

Function K_c22() As Variant
    On Error GoTo Galat
    K_c22 = CStr(True)
    Exit Function
Galat:
    K_c22 = "ERR " & Err.Number
End Function

Function K_c23() As Variant
    On Error GoTo Galat
    K_c23 = CStr(Empty)
    Exit Function
Galat:
    K_c23 = "ERR " & Err.Number
End Function

Function K_n01() As Variant
    On Error GoTo Galat
    K_n01 = IsNumeric("")
    Exit Function
Galat:
    K_n01 = "ERR " & Err.Number
End Function

Function K_n02() As Variant
    On Error GoTo Galat
    K_n02 = IsNumeric(" ")
    Exit Function
Galat:
    K_n02 = "ERR " & Err.Number
End Function

Function K_n03() As Variant
    On Error GoTo Galat
    K_n03 = IsNumeric("12")
    Exit Function
Galat:
    K_n03 = "ERR " & Err.Number
End Function

Function K_n04() As Variant
    On Error GoTo Galat
    K_n04 = IsNumeric("1.5")
    Exit Function
Galat:
    K_n04 = "ERR " & Err.Number
End Function

Function K_n05() As Variant
    On Error GoTo Galat
    K_n05 = IsNumeric("1,5")
    Exit Function
Galat:
    K_n05 = "ERR " & Err.Number
End Function

Function K_n06() As Variant
    On Error GoTo Galat
    K_n06 = IsNumeric("1.234,5")
    Exit Function
Galat:
    K_n06 = "ERR " & Err.Number
End Function

Function K_n07() As Variant
    On Error GoTo Galat
    K_n07 = IsNumeric("1e3")
    Exit Function
Galat:
    K_n07 = "ERR " & Err.Number
End Function

Function K_n08() As Variant
    On Error GoTo Galat
    K_n08 = IsNumeric("&H10")
    Exit Function
Galat:
    K_n08 = "ERR " & Err.Number
End Function

Function K_n09() As Variant
    On Error GoTo Galat
    K_n09 = IsNumeric("$5")
    Exit Function
Galat:
    K_n09 = "ERR " & Err.Number
End Function

Function K_n10() As Variant
    On Error GoTo Galat
    K_n10 = IsNumeric(True)
    Exit Function
Galat:
    K_n10 = "ERR " & Err.Number
End Function

Function K_n11() As Variant
    On Error GoTo Galat
    K_n11 = IsNumeric(Empty)
    Exit Function
Galat:
    K_n11 = "ERR " & Err.Number
End Function

Function K_n12() As Variant
    On Error GoTo Galat
    K_n12 = IsNumeric("5-")
    Exit Function
Galat:
    K_n12 = "ERR " & Err.Number
End Function

Function K_n13() As Variant
    On Error GoTo Galat
    K_n13 = IsNumeric("(5)")
    Exit Function
Galat:
    K_n13 = "ERR " & Err.Number
End Function

Function K_n14() As Variant
    On Error GoTo Galat
    K_n14 = IsNumeric(DateSerial(2026, 1, 1))
    Exit Function
Galat:
    K_n14 = "ERR " & Err.Number
End Function

Function K_t01() As Variant
    On Error GoTo Galat
    K_t01 = Mid("abcdef", 3)
    Exit Function
Galat:
    K_t01 = "ERR " & Err.Number
End Function

Function K_t02() As Variant
    On Error GoTo Galat
    K_t02 = Mid("abcdef", 3, 2)
    Exit Function
Galat:
    K_t02 = "ERR " & Err.Number
End Function

Function K_t03() As Variant
    On Error GoTo Galat
    K_t03 = Mid("abc", 5)
    Exit Function
Galat:
    K_t03 = "ERR " & Err.Number
End Function

Function K_t04() As Variant
    On Error GoTo Galat
    K_t04 = Left("abc", 0)
    Exit Function
Galat:
    K_t04 = "ERR " & Err.Number
End Function

Function K_t05() As Variant
    On Error GoTo Galat
    K_t05 = Left("abc", 10)
    Exit Function
Galat:
    K_t05 = "ERR " & Err.Number
End Function

Function K_t06() As Variant
    On Error GoTo Galat
    K_t06 = Right("abc", 5)
    Exit Function
Galat:
    K_t06 = "ERR " & Err.Number
End Function

Function K_t07() As Variant
    On Error GoTo Galat
    K_t07 = InStr("abcabc", "c")
    Exit Function
Galat:
    K_t07 = "ERR " & Err.Number
End Function

Function K_t08() As Variant
    On Error GoTo Galat
    K_t08 = InStr(4, "abcabc", "c")
    Exit Function
Galat:
    K_t08 = "ERR " & Err.Number
End Function

Function K_t09() As Variant
    On Error GoTo Galat
    K_t09 = InStr("abc", "")
    Exit Function
Galat:
    K_t09 = "ERR " & Err.Number
End Function

Function K_t10() As Variant
    On Error GoTo Galat
    K_t10 = InStr("", "a")
    Exit Function
Galat:
    K_t10 = "ERR " & Err.Number
End Function

Function K_t11() As Variant
    On Error GoTo Galat
    K_t11 = Replace("aaa", "a", "b")
    Exit Function
Galat:
    K_t11 = "ERR " & Err.Number
End Function

Function K_t12() As Variant
    On Error GoTo Galat
    K_t12 = Replace("abc", "", "x")
    Exit Function
Galat:
    K_t12 = "ERR " & Err.Number
End Function

Function K_t13() As Variant
    On Error GoTo Galat
    K_t13 = Trim("  a  b  ")
    Exit Function
Galat:
    K_t13 = "ERR " & Err.Number
End Function

Function K_t14() As Variant
    On Error GoTo Galat
    K_t14 = Len(12345)
    Exit Function
Galat:
    K_t14 = "ERR " & Err.Number
End Function

Function K_t15() As Variant
    On Error GoTo Galat
    K_t15 = Len(1.50)
    Exit Function
Galat:
    K_t15 = "ERR " & Err.Number
End Function

Function K_t16() As Variant
    On Error GoTo Galat
    K_t16 = StrReverse("abc")
    Exit Function
Galat:
    K_t16 = "ERR " & Err.Number
End Function

Function K_t17() As Variant
    On Error GoTo Galat
    K_t17 = Space(3) & "|"
    Exit Function
Galat:
    K_t17 = "ERR " & Err.Number
End Function

Function K_t18() As Variant
    On Error GoTo Galat
    K_t18 = String(3, "xy")
    Exit Function
Galat:
    K_t18 = "ERR " & Err.Number
End Function

Function K_t19() As Variant
    On Error GoTo Galat
    K_t19 = Chr(65) & Asc("a")
    Exit Function
Galat:
    K_t19 = "ERR " & Err.Number
End Function

Function K_t20() As Variant
    On Error GoTo Galat
    K_t20 = UBound(Split("a,b,c", ","))
    Exit Function
Galat:
    K_t20 = "ERR " & Err.Number
End Function

Function K_t21() As Variant
    On Error GoTo Galat
    K_t21 = UBound(Split("", ","))
    Exit Function
Galat:
    K_t21 = "ERR " & Err.Number
End Function

Function K_t22() As Variant
    On Error GoTo Galat
    K_t22 = Join(Split("a b c"), "-")
    Exit Function
Galat:
    K_t22 = "ERR " & Err.Number
End Function

Function K_t23() As Variant
    On Error GoTo Galat
    K_t23 = UBound(Array(1, 2, 3))
    Exit Function
Galat:
    K_t23 = "ERR " & Err.Number
End Function

Function K_t24() As Variant
    On Error GoTo Galat
    K_t24 = LBound(Array(1, 2))
    Exit Function
Galat:
    K_t24 = "ERR " & Err.Number
End Function

Function K_t25() As Variant
    On Error GoTo Galat
    K_t25 = InStrRev("abcabc", "b")
    Exit Function
Galat:
    K_t25 = "ERR " & Err.Number
End Function

Function K_p01() As Variant
    On Error GoTo Galat
    K_p01 = "a" < "B"
    Exit Function
Galat:
    K_p01 = "ERR " & Err.Number
End Function

Function K_p02() As Variant
    On Error GoTo Galat
    K_p02 = "abc" = "ABC"
    Exit Function
Galat:
    K_p02 = "ERR " & Err.Number
End Function

Function K_p03() As Variant
    On Error GoTo Galat
    K_p03 = "abc" < "abd"
    Exit Function
Galat:
    K_p03 = "ERR " & Err.Number
End Function

Function K_p04() As Variant
    On Error GoTo Galat
    K_p04 = StrComp("a", "A")
    Exit Function
Galat:
    K_p04 = "ERR " & Err.Number
End Function

Function K_p05() As Variant
    On Error GoTo Galat
    K_p05 = StrComp("a", "A", vbTextCompare)
    Exit Function
Galat:
    K_p05 = "ERR " & Err.Number
End Function

Function K_p06() As Variant
    On Error GoTo Galat
    K_p06 = "10" < "9"
    Exit Function
Galat:
    K_p06 = "ERR " & Err.Number
End Function

Function K_p07() As Variant
    On Error GoTo Galat
    K_p07 = 10 < "9"
    Exit Function
Galat:
    K_p07 = "ERR " & Err.Number
End Function

Function K_p08() As Variant
    On Error GoTo Galat
    K_p08 = "abc" > 5
    Exit Function
Galat:
    K_p08 = "ERR " & Err.Number
End Function

Function K_p09() As Variant
    On Error GoTo Galat
    K_p09 = Empty = 0
    Exit Function
Galat:
    K_p09 = "ERR " & Err.Number
End Function

Function K_p10() As Variant
    On Error GoTo Galat
    K_p10 = Empty = ""
    Exit Function
Galat:
    K_p10 = "ERR " & Err.Number
End Function

Function K_p11() As Variant
    On Error GoTo Galat
    K_p11 = "" = 0
    Exit Function
Galat:
    K_p11 = "ERR " & Err.Number
End Function

Function K_p12() As Variant
    On Error GoTo Galat
    K_p12 = "5" + 3
    Exit Function
Galat:
    K_p12 = "ERR " & Err.Number
End Function

Function K_p13() As Variant
    On Error GoTo Galat
    K_p13 = "5" & 3
    Exit Function
Galat:
    K_p13 = "ERR " & Err.Number
End Function

Function K_p14() As Variant
    On Error GoTo Galat
    K_p14 = "a" + "b"
    Exit Function
Galat:
    K_p14 = "ERR " & Err.Number
End Function

Function K_p15() As Variant
    On Error GoTo Galat
    K_p15 = "5" + "3"
    Exit Function
Galat:
    K_p15 = "ERR " & Err.Number
End Function

Function K_p16() As Variant
    On Error GoTo Galat
    K_p16 = True + 1
    Exit Function
Galat:
    K_p16 = "ERR " & Err.Number
End Function

Function K_p17() As Variant
    On Error GoTo Galat
    K_p17 = True & "x"
    Exit Function
Galat:
    K_p17 = "ERR " & Err.Number
End Function

Function K_p18() As Variant
    On Error GoTo Galat
    K_p18 = Not 5
    Exit Function
Galat:
    K_p18 = "ERR " & Err.Number
End Function

Function K_p19() As Variant
    On Error GoTo Galat
    K_p19 = 5 And 3
    Exit Function
Galat:
    K_p19 = "ERR " & Err.Number
End Function

Function K_p20() As Variant
    On Error GoTo Galat
    K_p20 = 5 Or 3
    Exit Function
Galat:
    K_p20 = "ERR " & Err.Number
End Function

Function K_p21() As Variant
    On Error GoTo Galat
    K_p21 = Not True
    Exit Function
Galat:
    K_p21 = "ERR " & Err.Number
End Function

Function K_p22() As Variant
    On Error GoTo Galat
    K_p22 = 5 Xor 3
    Exit Function
Galat:
    K_p22 = "ERR " & Err.Number
End Function

Function K_p23() As Variant
    On Error GoTo Galat
    K_p23 = IIf(1 > 2, "a", "b")
    Exit Function
Galat:
    K_p23 = "ERR " & Err.Number
End Function

Function K_p24() As Variant
    On Error GoTo Galat
    K_p24 = Choose(2, "x", "y", "z")
    Exit Function
Galat:
    K_p24 = "ERR " & Err.Number
End Function

Function K_f01() As Variant
    On Error GoTo Galat
    K_f01 = Format(1234.5, "#,##0.00")
    Exit Function
Galat:
    K_f01 = "ERR " & Err.Number
End Function

Function K_f02() As Variant
    On Error GoTo Galat
    K_f02 = Format(0.256, "0.0%")
    Exit Function
Galat:
    K_f02 = "ERR " & Err.Number
End Function

Function K_f03() As Variant
    On Error GoTo Galat
    K_f03 = Format(5, "000")
    Exit Function
Galat:
    K_f03 = "ERR " & Err.Number
End Function

Function K_f04() As Variant
    On Error GoTo Galat
    K_f04 = Format(1234567, "#,##0")
    Exit Function
Galat:
    K_f04 = "ERR " & Err.Number
End Function

Function K_f05() As Variant
    On Error GoTo Galat
    K_f05 = Format(-1234.5, "#,##0.00")
    Exit Function
Galat:
    K_f05 = "ERR " & Err.Number
End Function

Function K_f06() As Variant
    On Error GoTo Galat
    K_f06 = Format(0, "#,##0.00")
    Exit Function
Galat:
    K_f06 = "ERR " & Err.Number
End Function

Function K_f07() As Variant
    On Error GoTo Galat
    K_f07 = Format(0.5, "0")
    Exit Function
Galat:
    K_f07 = "ERR " & Err.Number
End Function

Function K_f08() As Variant
    On Error GoTo Galat
    K_f08 = Format(1.5, "0")
    Exit Function
Galat:
    K_f08 = "ERR " & Err.Number
End Function

Function K_f09() As Variant
    On Error GoTo Galat
    K_f09 = Format(2.5, "0")
    Exit Function
Galat:
    K_f09 = "ERR " & Err.Number
End Function

Function K_f10() As Variant
    On Error GoTo Galat
    K_f10 = Format(1234.5)
    Exit Function
Galat:
    K_f10 = "ERR " & Err.Number
End Function

Function K_f11() As Variant
    On Error GoTo Galat
    K_f11 = Format(True)
    Exit Function
Galat:
    K_f11 = "ERR " & Err.Number
End Function

Function K_f12() As Variant
    On Error GoTo Galat
    K_f12 = Format(DateSerial(2026, 3, 5), "dd/mm/yyyy")
    Exit Function
Galat:
    K_f12 = "ERR " & Err.Number
End Function

Function K_f13() As Variant
    On Error GoTo Galat
    K_f13 = Format(DateSerial(2026, 3, 5), "d mmm yyyy")
    Exit Function
Galat:
    K_f13 = "ERR " & Err.Number
End Function

Function K_f14() As Variant
    On Error GoTo Galat
    K_f14 = Format(DateSerial(2026, 3, 5), "dddd")
    Exit Function
Galat:
    K_f14 = "ERR " & Err.Number
End Function

Function K_f15() As Variant
    On Error GoTo Galat
    K_f15 = Format(DateSerial(2026, 3, 5), "mmmm yyyy")
    Exit Function
Galat:
    K_f15 = "ERR " & Err.Number
End Function

Function K_f16() As Variant
    On Error GoTo Galat
    K_f16 = Format(0.5, "#.##")
    Exit Function
Galat:
    K_f16 = "ERR " & Err.Number
End Function

Function K_f17() As Variant
    On Error GoTo Galat
    K_f17 = Format(1234.567, "0.0")
    Exit Function
Galat:
    K_f17 = "ERR " & Err.Number
End Function

Function K_d01() As Variant
    On Error GoTo Galat
    K_d01 = CStr(DateSerial(2026, 1, 5))
    Exit Function
Galat:
    K_d01 = "ERR " & Err.Number
End Function

Function K_d02() As Variant
    On Error GoTo Galat
    K_d02 = Weekday(DateSerial(2026, 1, 1))
    Exit Function
Galat:
    K_d02 = "ERR " & Err.Number
End Function

Function K_d03() As Variant
    On Error GoTo Galat
    K_d03 = Weekday(DateSerial(2026, 1, 1), vbMonday)
    Exit Function
Galat:
    K_d03 = "ERR " & Err.Number
End Function

Function K_d04() As Variant
    On Error GoTo Galat
    K_d04 = CStr(DateAdd("m", 1, DateSerial(2026, 1, 31)))
    Exit Function
Galat:
    K_d04 = "ERR " & Err.Number
End Function

Function K_d05() As Variant
    On Error GoTo Galat
    K_d05 = DateDiff("m", DateSerial(2025, 11, 30), DateSerial(2026, 2, 1))
    Exit Function
Galat:
    K_d05 = "ERR " & Err.Number
End Function

Function K_d06() As Variant
    On Error GoTo Galat
    K_d06 = DateDiff("yyyy", DateSerial(2025, 12, 31), DateSerial(2026, 1, 1))
    Exit Function
Galat:
    K_d06 = "ERR " & Err.Number
End Function

Function K_d07() As Variant
    On Error GoTo Galat
    K_d07 = DateDiff("ww", DateSerial(2026, 1, 3), DateSerial(2026, 1, 5))
    Exit Function
Galat:
    K_d07 = "ERR " & Err.Number
End Function

Function K_d08() As Variant
    On Error GoTo Galat
    K_d08 = DateDiff("q", DateSerial(2026, 3, 31), DateSerial(2026, 4, 1))
    Exit Function
Galat:
    K_d08 = "ERR " & Err.Number
End Function

Function K_d09() As Variant
    On Error GoTo Galat
    K_d09 = CStr(DateSerial(2026, 14, 1))
    Exit Function
Galat:
    K_d09 = "ERR " & Err.Number
End Function

Function K_d10() As Variant
    On Error GoTo Galat
    K_d10 = CStr(DateSerial(2026, 3, 0))
    Exit Function
Galat:
    K_d10 = "ERR " & Err.Number
End Function

Function K_d11() As Variant
    On Error GoTo Galat
    K_d11 = Month(DateSerial(2026, 2, 30))
    Exit Function
Galat:
    K_d11 = "ERR " & Err.Number
End Function

Function K_d12() As Variant
    On Error GoTo Galat
    K_d12 = MonthName(2)
    Exit Function
Galat:
    K_d12 = "ERR " & Err.Number
End Function

Function K_d13() As Variant
    On Error GoTo Galat
    K_d13 = WeekdayName(1)
    Exit Function
Galat:
    K_d13 = "ERR " & Err.Number
End Function

Function K_d14() As Variant
    On Error GoTo Galat
    K_d14 = CLng(DateSerial(2026, 1, 1))
    Exit Function
Galat:
    K_d14 = "ERR " & Err.Number
End Function

Function K_d15() As Variant
    On Error GoTo Galat
    K_d15 = CStr(CDate("2026-02-03"))
    Exit Function
Galat:
    K_d15 = "ERR " & Err.Number
End Function

Function K_d16() As Variant
    On Error GoTo Galat
    K_d16 = CStr(CDate("03/02/2026"))
    Exit Function
Galat:
    K_d16 = "ERR " & Err.Number
End Function

Function K_d17() As Variant
    On Error GoTo Galat
    K_d17 = CStr(DateValue("31/12/2025"))
    Exit Function
Galat:
    K_d17 = "ERR " & Err.Number
End Function

Function K_d18() As Variant
    On Error GoTo Galat
    K_d18 = CStr(DateValue("12/31/2025"))
    Exit Function
Galat:
    K_d18 = "ERR " & Err.Number
End Function

Function K_d19() As Variant
    On Error GoTo Galat
    K_d19 = DateDiff("d", DateSerial(2026, 1, 1), DateSerial(2026, 3, 1))
    Exit Function
Galat:
    K_d19 = "ERR " & Err.Number
End Function

Function K_d20() As Variant
    On Error GoTo Galat
    K_d20 = CStr(DateAdd("yyyy", 1, DateSerial(2024, 2, 29)))
    Exit Function
Galat:
    K_d20 = "ERR " & Err.Number
End Function

Sub JalankanKonformansi()
    Dim f As Integer, p As String
    p = ThisWorkbook.Path & Application.PathSeparator & "vba-golden.txt"
    f = FreeFile
    Open p For Output As #f
    Print #f, "a01" & vbTab & CStr(K_a01())
    Print #f, "a02" & vbTab & CStr(K_a02())
    Print #f, "a03" & vbTab & CStr(K_a03())
    Print #f, "a04" & vbTab & CStr(K_a04())
    Print #f, "a05" & vbTab & CStr(K_a05())
    Print #f, "a06" & vbTab & CStr(K_a06())
    Print #f, "a07" & vbTab & CStr(K_a07())
    Print #f, "a08" & vbTab & CStr(K_a08())
    Print #f, "a09" & vbTab & CStr(K_a09())
    Print #f, "a10" & vbTab & CStr(K_a10())
    Print #f, "a11" & vbTab & CStr(K_a11())
    Print #f, "a12" & vbTab & CStr(K_a12())
    Print #f, "a13" & vbTab & CStr(K_a13())
    Print #f, "a14" & vbTab & CStr(K_a14())
    Print #f, "a15" & vbTab & CStr(K_a15())
    Print #f, "a16" & vbTab & CStr(K_a16())
    Print #f, "a17" & vbTab & CStr(K_a17())
    Print #f, "r01" & vbTab & CStr(K_r01())
    Print #f, "r02" & vbTab & CStr(K_r02())
    Print #f, "r03" & vbTab & CStr(K_r03())
    Print #f, "r04" & vbTab & CStr(K_r04())
    Print #f, "r05" & vbTab & CStr(K_r05())
    Print #f, "r06" & vbTab & CStr(K_r06())
    Print #f, "r07" & vbTab & CStr(K_r07())
    Print #f, "r08" & vbTab & CStr(K_r08())
    Print #f, "r09" & vbTab & CStr(K_r09())
    Print #f, "r10" & vbTab & CStr(K_r10())
    Print #f, "r11" & vbTab & CStr(K_r11())
    Print #f, "r12" & vbTab & CStr(K_r12())
    Print #f, "r13" & vbTab & CStr(K_r13())
    Print #f, "r14" & vbTab & CStr(K_r14())
    Print #f, "r15" & vbTab & CStr(K_r15())
    Print #f, "r16" & vbTab & CStr(K_r16())
    Print #f, "r17" & vbTab & CStr(K_r17())
    Print #f, "c01" & vbTab & CStr(K_c01())
    Print #f, "c02" & vbTab & CStr(K_c02())
    Print #f, "c03" & vbTab & CStr(K_c03())
    Print #f, "c04" & vbTab & CStr(K_c04())
    Print #f, "c05" & vbTab & CStr(K_c05())
    Print #f, "c06" & vbTab & CStr(K_c06())
    Print #f, "c07" & vbTab & CStr(K_c07())
    Print #f, "c08" & vbTab & CStr(K_c08())
    Print #f, "c09" & vbTab & CStr(K_c09())
    Print #f, "c10" & vbTab & CStr(K_c10())
    Print #f, "c11" & vbTab & CStr(K_c11())
    Print #f, "c12" & vbTab & CStr(K_c12())
    Print #f, "c13" & vbTab & CStr(K_c13())
    Print #f, "c14" & vbTab & CStr(K_c14())
    Print #f, "c15" & vbTab & CStr(K_c15())
    Print #f, "c16" & vbTab & CStr(K_c16())
    Print #f, "c17" & vbTab & CStr(K_c17())
    Print #f, "c18" & vbTab & CStr(K_c18())
    Print #f, "c19" & vbTab & CStr(K_c19())
    Print #f, "c20" & vbTab & CStr(K_c20())
    Print #f, "c21" & vbTab & CStr(K_c21())
    Print #f, "c22" & vbTab & CStr(K_c22())
    Print #f, "c23" & vbTab & CStr(K_c23())
    Print #f, "n01" & vbTab & CStr(K_n01())
    Print #f, "n02" & vbTab & CStr(K_n02())
    Print #f, "n03" & vbTab & CStr(K_n03())
    Print #f, "n04" & vbTab & CStr(K_n04())
    Print #f, "n05" & vbTab & CStr(K_n05())
    Print #f, "n06" & vbTab & CStr(K_n06())
    Print #f, "n07" & vbTab & CStr(K_n07())
    Print #f, "n08" & vbTab & CStr(K_n08())
    Print #f, "n09" & vbTab & CStr(K_n09())
    Print #f, "n10" & vbTab & CStr(K_n10())
    Print #f, "n11" & vbTab & CStr(K_n11())
    Print #f, "n12" & vbTab & CStr(K_n12())
    Print #f, "n13" & vbTab & CStr(K_n13())
    Print #f, "n14" & vbTab & CStr(K_n14())
    Print #f, "t01" & vbTab & CStr(K_t01())
    Print #f, "t02" & vbTab & CStr(K_t02())
    Print #f, "t03" & vbTab & CStr(K_t03())
    Print #f, "t04" & vbTab & CStr(K_t04())
    Print #f, "t05" & vbTab & CStr(K_t05())
    Print #f, "t06" & vbTab & CStr(K_t06())
    Print #f, "t07" & vbTab & CStr(K_t07())
    Print #f, "t08" & vbTab & CStr(K_t08())
    Print #f, "t09" & vbTab & CStr(K_t09())
    Print #f, "t10" & vbTab & CStr(K_t10())
    Print #f, "t11" & vbTab & CStr(K_t11())
    Print #f, "t12" & vbTab & CStr(K_t12())
    Print #f, "t13" & vbTab & CStr(K_t13())
    Print #f, "t14" & vbTab & CStr(K_t14())
    Print #f, "t15" & vbTab & CStr(K_t15())
    Print #f, "t16" & vbTab & CStr(K_t16())
    Print #f, "t17" & vbTab & CStr(K_t17())
    Print #f, "t18" & vbTab & CStr(K_t18())
    Print #f, "t19" & vbTab & CStr(K_t19())
    Print #f, "t20" & vbTab & CStr(K_t20())
    Print #f, "t21" & vbTab & CStr(K_t21())
    Print #f, "t22" & vbTab & CStr(K_t22())
    Print #f, "t23" & vbTab & CStr(K_t23())
    Print #f, "t24" & vbTab & CStr(K_t24())
    Print #f, "t25" & vbTab & CStr(K_t25())
    Print #f, "p01" & vbTab & CStr(K_p01())
    Print #f, "p02" & vbTab & CStr(K_p02())
    Print #f, "p03" & vbTab & CStr(K_p03())
    Print #f, "p04" & vbTab & CStr(K_p04())
    Print #f, "p05" & vbTab & CStr(K_p05())
    Print #f, "p06" & vbTab & CStr(K_p06())
    Print #f, "p07" & vbTab & CStr(K_p07())
    Print #f, "p08" & vbTab & CStr(K_p08())
    Print #f, "p09" & vbTab & CStr(K_p09())
    Print #f, "p10" & vbTab & CStr(K_p10())
    Print #f, "p11" & vbTab & CStr(K_p11())
    Print #f, "p12" & vbTab & CStr(K_p12())
    Print #f, "p13" & vbTab & CStr(K_p13())
    Print #f, "p14" & vbTab & CStr(K_p14())
    Print #f, "p15" & vbTab & CStr(K_p15())
    Print #f, "p16" & vbTab & CStr(K_p16())
    Print #f, "p17" & vbTab & CStr(K_p17())
    Print #f, "p18" & vbTab & CStr(K_p18())
    Print #f, "p19" & vbTab & CStr(K_p19())
    Print #f, "p20" & vbTab & CStr(K_p20())
    Print #f, "p21" & vbTab & CStr(K_p21())
    Print #f, "p22" & vbTab & CStr(K_p22())
    Print #f, "p23" & vbTab & CStr(K_p23())
    Print #f, "p24" & vbTab & CStr(K_p24())
    Print #f, "f01" & vbTab & CStr(K_f01())
    Print #f, "f02" & vbTab & CStr(K_f02())
    Print #f, "f03" & vbTab & CStr(K_f03())
    Print #f, "f04" & vbTab & CStr(K_f04())
    Print #f, "f05" & vbTab & CStr(K_f05())
    Print #f, "f06" & vbTab & CStr(K_f06())
    Print #f, "f07" & vbTab & CStr(K_f07())
    Print #f, "f08" & vbTab & CStr(K_f08())
    Print #f, "f09" & vbTab & CStr(K_f09())
    Print #f, "f10" & vbTab & CStr(K_f10())
    Print #f, "f11" & vbTab & CStr(K_f11())
    Print #f, "f12" & vbTab & CStr(K_f12())
    Print #f, "f13" & vbTab & CStr(K_f13())
    Print #f, "f14" & vbTab & CStr(K_f14())
    Print #f, "f15" & vbTab & CStr(K_f15())
    Print #f, "f16" & vbTab & CStr(K_f16())
    Print #f, "f17" & vbTab & CStr(K_f17())
    Print #f, "d01" & vbTab & CStr(K_d01())
    Print #f, "d02" & vbTab & CStr(K_d02())
    Print #f, "d03" & vbTab & CStr(K_d03())
    Print #f, "d04" & vbTab & CStr(K_d04())
    Print #f, "d05" & vbTab & CStr(K_d05())
    Print #f, "d06" & vbTab & CStr(K_d06())
    Print #f, "d07" & vbTab & CStr(K_d07())
    Print #f, "d08" & vbTab & CStr(K_d08())
    Print #f, "d09" & vbTab & CStr(K_d09())
    Print #f, "d10" & vbTab & CStr(K_d10())
    Print #f, "d11" & vbTab & CStr(K_d11())
    Print #f, "d12" & vbTab & CStr(K_d12())
    Print #f, "d13" & vbTab & CStr(K_d13())
    Print #f, "d14" & vbTab & CStr(K_d14())
    Print #f, "d15" & vbTab & CStr(K_d15())
    Print #f, "d16" & vbTab & CStr(K_d16())
    Print #f, "d17" & vbTab & CStr(K_d17())
    Print #f, "d18" & vbTab & CStr(K_d18())
    Print #f, "d19" & vbTab & CStr(K_d19())
    Print #f, "d20" & vbTab & CStr(K_d20())
    Close #f
    MsgBox "Selesai. Berkas hasil: " & p
End Sub
