"use client";

// lib/Linkify.js
import React from "react";

// lib/i18nEn.js
var EN = {
  // Round 746 — server error messages shown in the form
  "B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o. Vui l\xF2ng t\u1EA3i l\u1EA1i trang v\xE0 ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o.": "This song has already been declared. Please reload the page and choose to delete the old declaration or review the one already submitted.",
  "Ch\u01B0a x\xE1c minh email, ho\u1EB7c n\u1ED9i dung \u0111\xE3 thay \u0111\u1ED5i sau khi x\xE1c minh. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i \u0111\u1EC3 nh\u1EADn m\xE3 m\u1EDBi.": "The email has not been verified, or the content changed after verification. Please press send again to get a new code.",
  "D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7.": "Invalid data.",
  "Email kh\xF4ng kh\u1EDBp v\u1EDBi email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o.": "The email does not match the one used for the declaration.",
  "H\u1EC7 th\u1ED1ng email ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh. Vui l\xF2ng b\xE1o VIEENT.": "The email system is not configured. Please tell VIEENT.",
  "Khai b\xE1o c\u0169 kh\xF4ng c\xF2n hi\u1EC7u l\u1EF1c. Vui l\xF2ng t\u1EA3i l\u1EA1i trang.": "The old declaration is no longer valid. Please reload the page.",
  "Khai b\xE1o c\u0169 kh\xF4ng c\xF3 email \u0111\u1EC3 x\xE1c nh\u1EADn. Vui l\xF2ng li\xEAn h\u1EC7 VIEENT (AR) \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3.": "The old declaration has no email to confirm with. Please contact VIEENT (AR) for help.",
  "Khai b\xE1o m\u1EDBi ph\u1EA3i c\xF9ng t\xEAn b\xE0i h\xE1t v\xE0 ngh\u1EC7 s\u0129 v\u1EDBi khai b\xE1o c\u0169.": "The new declaration must have the same song title and artist as the old one.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng ki\u1EC3m tra \u0111\u1ECBa ch\u1EC9 email v\xE0 th\u1EED l\u1EA1i.": "Could not send the confirmation code email. Please check the email address and try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send the confirmation code email. Please try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send the email. Please try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u k\xFD t\u1EDBi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n. Vui l\xF2ng ki\u1EC3m tra email c\u1EE7a h\u1ECD v\xE0 th\u1EED l\u1EA1i.": "Could not send the signing request to the rights holder. Please check their email and try again.",
  "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c file PDF \u0111\u1EC3 g\u1EEDi k\xFD. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not create the PDF for signing. Please try again.",
  "Link kh\xF4ng h\u1EE3p l\u1EC7.": "Invalid link.",
  "M\xE3 kh\xF4ng \u0111\xFAng.": "Incorrect code.",
  "M\xE3 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3.": "The code has expired. Please press resend.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.": "Too many wrong attempts. Please press resend for a new code.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.": "Too many wrong attempts. Please resend a new code.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many wrong attempts. Please try again in 10 minutes.",
  "Phi\xEAn x\xE1c nh\u1EADn xo\xE1 khai b\xE1o c\u0169 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng l\xE0m l\u1EA1i b\u01B0\u1EDBc x\xE1c nh\u1EADn.": "The confirmation to delete the old declaration has expired. Please redo the confirmation step.",
  "Phi\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng nh\u1EADp l\u1EA1i t\xEAn b\xE0i h\xE1t \u0111\u1EC3 ki\u1EC3m tra.": "The session has expired. Please re-enter the song title to check.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many submissions. Please try again in 10 minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many submissions. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t ki\u1EC3m tra. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many checks. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t truy c\u1EADp. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many requests. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t t\xECm. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many searches. Please try again in a few minutes.",
  "Th\u1EC3 lo\u1EA1i ph\u1EA3i ch\u1ECDn t\u1EEB danh s\xE1ch.": "The genre must be chosen from the list.",
  "Vui l\xF2ng nh\u1EADp l\xFD do xo\xE1 khai b\xE1o c\u0169 (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).": "Please enter the reason for deleting the old declaration (at least 5 characters).",
  "\u0110\xE3 g\u1EEDi m\xE3 qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many codes sent. Please try again in 10 minutes.",
  "\u0110\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Sent too many times. Please try again in 10 minutes.",
  // Round 745 — AI-assisted music release policy
  "\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT \xE1p d\u1EE5ng c\xE1c quy \u0111\u1ECBnh sau v\u1EDBi m\u1ECDi s\u1EA3n ph\u1EA9m \xE2m nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng c\xF4ng ngh\u1EC7 AI:": "To ensure compliance with the distribution platforms' policies and limit copyright risks, VIEENT applies the following rules to every music product that uses AI technology:",
  "1. Kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI": "1. No 100% AI products",
  "Kh\xF4ng ti\u1EBFp nh\u1EADn c\xE1c s\u1EA3n ph\u1EA9m m\xE0 c\u1EA3 beat v\xE0 vocal \u0111\u1EC1u \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.": "We do not accept products in which both the beat and the vocals are created entirely by AI.",
  "2. B\u1EAFt bu\u1ED9c c\xF3 b\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt": "2. An original with a real human vocal is required",
  "M\u1ED7i t\xE1c ph\u1EA9m ph\u1EA3i c\xF3 m\u1ED9t b\u1EA3n g\u1ED1c do ca s\u0129 th\u1EADt th\u1EC3 hi\u1EC7n. B\u1EA3n g\u1ED1c n\xE0y \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh c\xF3 s\u1EED d\u1EE5ng AI.": "Every work must have an original performed by a real singer. This original is released first; AI-assisted derivative versions may only be released afterwards.",
  "3. Beat ph\u1EA3i c\xF3 s\u1EF1 s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi": "3. The beat must have human creativity",
  "Beat ph\u1EA3i \u0111\u01B0\u1EE3c ch\u1EC9nh s\u1EEDa ho\u1EB7c s\u1EA3n xu\u1EA5t l\u1EA1i, th\u1EC3 hi\u1EC7n r\xF5 s\u1EF1 can thi\u1EC7p s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi, kh\xF4ng d\xF9ng nguy\xEAn b\u1EA3n do AI t\u1EA1o ra.": "The beat must be edited or re-produced, showing clear creative human input \u2014 the AI-generated original must not be used as is.",
  "4. Cung c\u1EA5p file multitrack (stems)": "4. Provide multitrack files (stems)",
  "\u0110\u1ED1i t\xE1c cam k\u1EBFt cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 file multitrack (stems) khi VIEENT ho\u1EB7c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i y\xEAu c\u1EA7u.": "The partner undertakes to provide complete multitrack files (stems) whenever VIEENT or the distribution platform requests them.",
  "5. S\u1EED d\u1EE5ng t\xE0i kho\u1EA3n AI c\xF3 quy\u1EC1n th\u01B0\u01A1ng m\u1EA1i": "5. Use an AI account with commercial rights",
  "N\u1EBFu s\u1EED d\u1EE5ng Suno, Udio ho\u1EB7c b\u1EA5t k\u1EF3 n\u1EC1n t\u1EA3ng t\u1EA1o nh\u1EA1c AI n\xE0o kh\xE1c, \u0111\u1ED1i t\xE1c ph\u1EA3i d\xF9ng g\xF3i tr\u1EA3 ph\xED (Pro / Premium / Creator\u2026) c\xF3 bao g\u1ED3m quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i (Commercial Rights).": "If using Suno, Udio or any other AI music platform, the partner must use a paid plan (Pro / Premium / Creator\u2026) that includes commercial exploitation rights (Commercial Rights).",
  "6. Cam k\u1EBFt v\u1EC1 quy\u1EC1n v\xE0 tr\xE1ch nhi\u1EC7m": "6. Commitment on rights and responsibility",
  "\u0110\u1ED1i t\xE1c cam k\u1EBFt c\xF3 \u0111\u1EA7y \u0111\u1EE7 quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i \u0111\u1ED1i v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EF1 ch\u1ECBu to\xE0n b\u1ED9 tr\xE1ch nhi\u1EC7m n\u1EBFu ph\xE1t sinh tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.": "The partner undertakes to hold full commercial exploitation rights to the product and bears sole responsibility for any copyright dispute that arises.",
  "VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i ph\xE1t h\xE0nh ho\u1EB7c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m vi ph\u1EA1m c\xE1c quy \u0111\u1ECBnh tr\xEAn.": "VIEENT reserves the right to refuse to release, or to take down, any product that violates the rules above.",
  "03 . QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI": "03 . AI-ASSISTED MUSIC RELEASE POLICY",
  "QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI": "AI-ASSISTED MUSIC RELEASE POLICY",
  "\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT s\u1EBD t\u1EEB ch\u1ED1i c\xE1c t\xE1c ph\u1EA9m \u0111\u01B0\u1EE3c l\xE0m ho\xE0n to\xE0n b\u1EB1ng AI c\u1EA3 ph\u1EA7n vocal v\xE0 beat.": "To ensure compliance with the distribution platforms' policies and limit copyright risks, VIEENT will reject works made entirely with AI, both vocals and beat.",
  "Xem th\xEAm c\xE1c quy \u0111\u1ECBnh v\u1EC1 ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng A.I c\u1EE7a VIEENT": "Read VIEENT's rules on releasing music that uses A.I.",
  "T\xF4i \u0111\xE3 hi\u1EC3u, ti\u1EBFp t\u1EE5c": "I understand, continue",
  "Quay l\u1EA1i": "Back",
  "Thu g\u1ECDn": "Collapse",
  "T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi": "I have read and agree to",
  "Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI": "the AI-assisted music release policy",
  "c\u1EE7a VIEENT.": "of VIEENT.",
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's AI-assisted music release policy.",
  "   Ghi ch\xFA c\u1EE7a \u0111\u1ED1i t\xE1c": "   Partner's note",
  "   Lo\u1EA1i h\xECnh": "   Type",
  "   Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c (Featuring)": "   Featuring artist",
  "   Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi": "   Lyricist",
  "  \xB7  Ng\xE0y ph\xE1t h\xE0nh: ": "  \xB7  Release date: ",
  " \u2014 b\u1EA5m T\u1EA3i l\xEAn v\xE0 ch\u1ECDn l\u1EA1i \u0110\xDANG file n\xE0y \u0111\u1EC3 ti\u1EBFp t\u1EE5c t\u1EEB ch\u1ED7 \u0111\xE3 g\u1EEDi, ho\u1EB7c d\xE1n link thay th\u1EBF.": " \u2014 press Upload and pick EXACTLY this same file again to continue from where it stopped, or paste a link instead.",
  " (ch\xEDnh th\u1EE9c)": " (final)",
  " (\u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y)": " (has released with VIEENT before)",
  " / Thi\u1EBFt k\u1EBF": " / Design",
  " \u0111\u1EC3 ph\xE1t h\xE0nh ca kh\xFAc n\xE0y, g\u1ED3m:": " to release this song, including:",
  " gi\xE2y": " sec",
  " Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email, n\xEAn file \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i v\u1EC1 thi\u1EBFt b\u1ECB.": " The email could not be sent, so the file was downloaded to your device.",
  " v\xE0 ": " and ",
  "\u2014 b\u1EA5m bi\u1EC3u t\u01B0\u1EE3ng \u1EDF tr\xEAn \u0111\u1EC3 th\xEAm.": "\u2014 press the icon above to add more.",
  "\u2014 ch\u1EC9 \u0111\u1EC3 VIEENT xem th\u1EED giao di\u1EC7n. D\u1EEF li\u1EC7u g\u1EEDi \u1EDF \u0111\xE2y ch\u1EC9 d\xF9ng \u0111\u1EC3 ki\u1EC3m tra.": "\u2014 just for VIEENT to preview the layout. Data sent here is only used for testing.",
  "\u2014 d\xF9ng cho s\u1EA3n ph\u1EA9m th\u1EED. G\u1EEDi \u1EDF cu\u1ED1i form s\u1EBD t\u1EA1o khai b\xE1o th\u1EADt (c\xF3 email m\xE3, ticket cho AR).": "\u2014 for test products. Sending at the end of the form creates a real declaration (code email, ticket for AR).",
  "\u2014 d\xF9ng cho s\u1EA3n ph\u1EA9m th\u1EED. G\u1EEDi \u1EDF \u0111\xE2y s\u1EBD t\u1EA1o khai b\xE1o th\u1EADt (c\xF3 email m\xE3, ticket cho AR) n\xEAn h\xE3y d\xF9ng s\u1EA3n ph\u1EA9m test.": "\u2014 for test products. Sending here creates a real declaration (code email, ticket for AR), so please use a test product.",
  "\u2014 Th\u1EC3 lo\u1EA1i {0} \u2014": "\u2014 Genre {0} \u2014",
  ", g\u1ED3m:": ", including:",
  ". Nh\u1EADp m\xE3:": ". Enter the code:",
  "\xB7 \u0110\u1EEBng \u0111\xF3ng trang cho t\u1EDBi khi xong. M\u1EA5t m\u1EA1ng th\xEC t\u1EF1 th\u1EED l\u1EA1i.": "\xB7 Please keep this page open until it finishes. If the connection drops it retries automatically.",
  "(d\xE1n link Drive / Docs ch\u1EE9a l\u1EDDi, ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t / paste a link or the full lyrics)": ["(paste a Drive / Docs link containing the lyrics, or paste the full lyrics)", true],
  "(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)": "(the 60s TikTok clip starts at second\u2026)",
  "(ghi t\xEAn h\xE3ng \u0111\u0129a, ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)": "(enter the label name, or the artist name if there is no label)",
  "(h\u1ECD & t\xEAn th\u1EADt, ho\u1EB7c \xEDt nh\u1EA5t 2 ch\u1EEF, m\u1ED7i ch\u1EEF \u2265 2 k\xFD t\u1EF1 / real full name or at least 2 words, 2+ characters each)": ["(real full name, or at least 2 words, 2+ characters each)", true],
  "(\xEDt nh\u1EA5t": "(at least",
  "(Khai b\xE1o chi ti\u1EBFt 03 nh\xF3m quy\u1EC1n \u0111\u01B0\u1EE3c th\u1EF1c hi\u1EC7n \u1EDF form Khai b\xE1o b\u1EA3n quy\u1EC1n ri\xEAng.)": "(The detailed declaration of the 3 rights is done in the separate Copyright declaration form.)",
  "(kh\xF4ng b\u1EAFt bu\u1ED9c)": "(optional)",
  "(kh\xF4ng c\xF3)": "(none)",
  "(m\u1ED7i link m\u1ED9t d\xF2ng \u2014 b\u1EA5m + \u0111\u1EC3 th\xEAm)": "(one link per row \u2014 press + to add)",
  "(n\u1EBFu c\xF3 / if any)": ["(if any)", true],
  "(n\u1EBFu c\xF3)": "(if any)",
  "(n\u1EBFu kh\xE1c ng\u01B0\u1EDDi s\xE1ng t\xE1c / if different from the composer)": ["(if different from the composer)", true],
  "(n\u1EBFu l\u1EA7n \u0111\u1EA7u ph\xE1t h\xE0nh v\u1EDBi VIEENT \u2014 b\u1EAFt bu\u1ED9c Spotify v\xE0 Apple Music)": "(if this is your first release with VIEENT \u2014 Spotify and Apple Music are required)",
  "(Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)": "(Performing Rights / Artist)",
  "(Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)": "(Master Rights / Recording)",
  "(Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)": "(Publishing Rights / Composition)",
  "(s\u1EEDa)": "(edited)",
  "(t\u1ED1i \u0111a 02 th\u1EC3 lo\u1EA1i m\xF4 t\u1EA3 \u0111\xFAng nh\u1EA5t v\u1EC1 b\xE0i h\xE1t / up to 2 genres that best describe the song)": ["(up to 2 genres that best describe the song)", true],
  "(xem b\xEAn d\u01B0\u1EDBi)": "(see below)",
  "). B\u1EA1n v\u1EABn t\u1EA3i \u0111\u01B0\u1EE3c file b\xEAn d\u01B0\u1EDBi.": "). You can still download the file below.",
  '). N\u1EBFu ch\u1EC9 c\u1EA7n ph\xE1t h\xE0nh, h\xE3y \u0111\u1ED5i "Lo\u1EA1i d\u1EF1 \xE1n" th\xE0nh Ch\u1EC9 ph\xE1t h\xE0nh.': '). If you only need to release, change "Project type" to Release only.',
  "[VIEENT] Khai b\xE1o b\u1EA3n quy\u1EC1n - {0}": "[VIEENT] Copyright declaration - {0}",
  "{0} - {1} - TH\xD4NG TIN PH\xC1T H\xC0NH": "{0} - {1} - RELEASE INFORMATION",
  '{0}: ch\u1EC9 ch\u1ECDn "s\u1EDF h\u1EEFu" ho\u1EB7c "\u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", kh\xF4ng ch\u1ECDn c\u1EA3 hai.': '{0}: choose either "owned" or "licensed", not both.',
  "{0}. Link profile ngh\u1EC7 s\u0129": "{0}. Artist profile links",
  "\u2022 TikTok: T\u1ED1i thi\u1EC3u 24h.\n\u2022 Zing MP3: T\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn t\u1EEB Th\u1EE9 2 \u2013 Th\u1EE9 5).\n\u2022 Meta (Facebook/Instagram): T\u1ED1i thi\u1EC3u 04 ng\xE0y.": "\u2022 TikTok: at least 24h.\n\u2022 Zing MP3: at least 48h (accepted Monday \u2013 Thursday only).\n\u2022 Meta (Facebook/Instagram): at least 4 days.",
  "\u2190 Quay l\u1EA1i ch\u1EC9nh s\u1EEDa": "\u2190 Back to editing",
  "+ Th\xEAm track": "+ Add track",
  "\u25CF \u0111\xE3 ghi ri\xEAng": "\u25CF filled separately",
  "\u26A0\uFE0F Tr\xECnh duy\u1EC7t/m\u1EA1ng n\xE0y kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive. H\xE3y th\u1EED m\u1EA1ng kh\xE1c ho\u1EB7c d\xE1n link (Drive/WeTransfer) v\xE0o \xF4 b\xEAn tr\xEAn.": "\u26A0\uFE0F This browser/network cannot send directly to Drive. Try another network or paste a link (Drive/WeTransfer) in the box above.",
  "\u2713 \u0110\xE3 copy": "\u2713 Copied",
  "\u2713 \u0110\xE3 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (Data).": "\u2713 Saved to the product's Drive folder (Data).",
  "\u2713 \u0110\xE3 t\u1EA3i l\xEAn: {0} ({1})": "\u2713 Uploaded: {0} ({1})",
  "\u2713 \u0110ang d\xF9ng link l\u1EDDi b\xE0i h\xE1t.": "\u2713 Using the lyrics link.",
  "\u2715 Hu\u1EF7 (": "\u2715 Cancel (",
  "\u2B06 T\u1EA3i l\xEAn": "\u2B06 Upload",
  "\u2B07 T\u1EA3i file Word \u2014 Metadata (Lyrics) (.docx)": "\u2B07 Download Word file \u2014 Metadata (Lyrics) (.docx)",
  "\u2B07 T\u1EA3i file Word \u2014 Th\xF4ng tin ph\xE1t h\xE0nh (.docx)": "\u2B07 Download Word file \u2014 Release information (.docx)",
  "\u2B07 T\u1EA3i PDF \u2014 Th\xF4ng tin ph\xE1t h\xE0nh": "\u2B07 Download PDF \u2014 Release information",
  "01 . X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG": "01. COPYRIGHT CONFIRMATION & TERMS OF USE",
  "01. X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG (COPYRIGHT DECLARATION & TERMS)": "01. COPYRIGHT CONFIRMATION & TERMS OF USE (COPYRIGHT DECLARATION & TERMS)",
  "02 . QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N": "02. PROJECT SUBMISSION DEADLINES",
  "02. QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N (DEADLINE SEEDING & RELEASE)": "02. PROJECT SUBMISSION DEADLINES (DEADLINE SEEDING & RELEASE)",
  "03. TH\xD4NG TIN K\u1EF8 THU\u1EACT & H\u1ED2 S\u01A0 PH\xC1T H\xC0NH (METADATA & RELEASE ASSETS)": "03. TECHNICAL INFORMATION & RELEASE DOSSIER (METADATA & RELEASE ASSETS)",
  "1. \u0110\u1ED3ng \xFD xo\xE1": "1. Agree to delete",
  "1. T\xEAn s\u1EA3n ph\u1EA9m": "1. Product title",
  "1.91:1 \xB7 800x418 \u2192 1200x628 px \xB7 .JPG \xB7 t\u1ED1i \u0111a 1MB": "1.91:1 \xB7 800x418 \u2192 1200x628 px \xB7 .JPG \xB7 max 1MB",
  "10. Ng\xE0y gi\u1EDD ph\xE1t h\xE0nh": "10. Release date & time",
  "16:9 \xB7 .MOV/.MP4 \xB7 t\u1ED1i \u0111a 30 gi\xE2y \xB7 t\u1ED1i \u0111a 500MB \xB7 t\u1ED1i thi\u1EC3u 1280x720 \xB7 \xE2m thanh chu\u1EA9n h\xF3a theo Spotify": "16:9 \xB7 .MOV/.MP4 \xB7 max 30 seconds \xB7 max 500MB \xB7 min 1280x720 \xB7 audio normalised to Spotify's standard",
  "2. Th\u1EC3 lo\u1EA1i": "2. Genre",
  "2. Xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o": "2. View the submitted declaration",
  "3. Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)": "3. Main artist",
  "4. S\xE1ng t\xE1c": "4. Composer",
  "8. Ng\xE0y ph\xE1t h\xE0nh demo TikTok": "8. TikTok demo release date",
  "A. D\u1EEE LI\u1EC6U S\u1EA2N PH\u1EA8M (METADATA)": "A. PRODUCT DATA (METADATA)",
  "\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng \u2014 \u0111\u01B0\u1EE3c l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m": "screenshot of messages / emails / contract \u2014 saved to the product's Drive folder",
  "\u1EA3nh h\u1EADu tr\u01B0\u1EDDng, stills t\u1EEB MV": "behind-the-scenes photos, stills from the MV",
  "\u1EA2nh minh ch\u1EE9ng: ": "Proof picture: ",
  "\xC1p d\u1EE5ng cho c\xE1c d\u1EF1 \xE1n \u0111\u0103ng k\xFD Pitching Editorial Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1.": "For projects registering for Editorial Banner pitching on digital music platforms.",
  "B. CH\u1EC8 PH\xC1T H\xC0NH / ONLY DELIVER": "B. RELEASE ONLY / ONLY DELIVER",
  "B. T\u01AF LI\u1EC6U TRUY\u1EC0N TH\xD4NG (PROMO ASSETS)": "B. PROMO ASSETS",
  "B\xE0i h\xE1t": "Song",
  "B\xE0i h\xE1t \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o, b\u1EA1n c\xF3 ch\u1EAFc mu\u1ED1n xo\xE1 khai b\xE1o c\u0169?": "This song has already been declared. Are you sure you want to delete the previous declaration?",
  "B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o \u2014 vui l\xF2ng ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o.": "This song has already been declared \u2014 please choose to delete the previous declaration or view the submitted one.",
  "B\u1EA5m \u0111\u1EC3 xem h\u01B0\u1EDBng d\u1EABn \u0111i\u1EC1n form": "Click to see how to fill in the form",
  "B\u1EA5m T\u1EA3i l\xEAn \u0111\u1EC3 g\u1EEDi th\u1EB3ng v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (t\u1ED1i \u0111a 500MB/file), ho\u1EB7c d\xE1n link n\u1EBFu file l\u1EDBn h\u01A1n.": "Press Upload to send straight to the product's Drive folder (max 500MB/file), or paste a link if the file is larger.",
  "B\u1EA1n c\xF3 th\u1EC3 xem l\u1EA1i, s\u1EEDa v\xE0 t\u1EA3i th\xEAm file t\u1EA1i trang ri\xEAng.": "You can review, edit and upload more files on your own page.",
  "B\u1EA2N DEMO": "DEMO VERSION",
  "B\u1EA3n khai b\xE1o (PDF) \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}.": "The declaration (PDF) has been sent to {0}.",
  "B\u1EA3n khai b\xE1o (PDF) s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.": "The declaration (PDF) will be sent to this email.",
  "B\u1EB1ng ch\u1EE9ng x\xE1c nh\u1EADn l\u01B0u tr\xEAn h\u1EC7 th\u1ED1ng VIEENT.": "Confirmation evidence is stored on the VIEENT system.",
  "B\u1EB1ng vi\u1EC7c \u0111i\u1EC1n v\xE0 g\u1EEDi B\u1EA3n Th\xF4ng Tin Ph\xE1t H\xE0nh n\xE0y, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 cam k\u1EBFt:": "By completing and submitting this Release Information form, you (the Partner and Artist) commit that:",
  "B\u1EA5t c\u1EE9 \u0111i\u1EC1u g\xEC b\u1EA1n mu\u1ED1n VIEENT l\u01B0u \xFD v\u1EC1 s\u1EA3n ph\u1EA9m n\xE0y (kh\xF4ng b\u1EAFt bu\u1ED9c).": "Anything you want VIEENT to know about this product (optional).",
  "B\u1EAFt \u0111\u1EA7u l\u1EA1i": "Start over",
  "B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n": "The Publisher has the right to",
  "B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu \u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.": "The Publisher has the right to immediately take down the product, suspend the cooperation and deduct revenue to remedy the consequences.",
  "Bi\u1EC3u di\u1EC5n": "Performing",
  "b\u1ED9 \u1EA3nh ngh\u1EC7 s\u0129 ch\u1EA5t l\u01B0\u1EE3ng cao": "high-quality set of artist photos",
  "B\u01B0\u1EDBc 1/2": "Step 1/2",
  "B\u01B0\u1EDBc 2 (ti\u1EBFp theo): Th\xF4ng tin ph\xE1t h\xE0nh": "Step 2 (next): Release information",
  "C. T\u01AF LI\u1EC6U THI\u1EBET K\u1EBE (DESIGN SPECS)": "C. DESIGN SPECS",
  "ca kh\xFAc n\xE0y": "this song",
  "Ca s\u0129 / ngh\u1EC7 s\u0129 tr\xECnh b\xE0y ch\xEDnh tr\xEAn b\u1EA3n ghi.": "The lead singer / main performing artist on the recording.",
  "c\xE1c ca kh\xFAc trong {0} n\xE0y": "the songs in this {0}",
  "C\xE1c \xF4 link ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Link boxes must start with http:// or https://.",
  "Link profile ngh\u1EC7 s\u0129 ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://. \xD4 ch\u01B0a \u0111\xFAng: {0}": "Artist profile links must start with http:// or https://. Boxes to fix: {0}",
  "Link b\xE0i g\u1ED1c ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The original-song link must start with http:// or https://.",
  "B\u1EA3n ph\xE1i sinh {0}: {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Version {0}: {1} must start with http:// or https://.",
  "\xD4 link \u201C{0}\u201D ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The \u201C{0}\u201D link box must start with http:// or https://.",
  "Link profile {0} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The {0} profile link must start with http:// or https://.",
  "Link sound demo {0} ph\u1EA3i l\xE0 \u0111\u01B0\u1EDDng link b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Sound demo link {0} must start with http:// or https://.",
  "C\xE1c \xF4 link ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://. \xD4 ch\u01B0a \u0111\xFAng: {0}": "Link boxes must start with http:// or https://. Boxes to fix: {0}",
  "C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:": "Rights licensed for use by the rights owner:",
  "C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:": "Rights I own:",
  "CAM K\u1EBET CH\u1ED0NG GIAN L\u1EACN & TR\xC1CH NHI\u1EC6M PH\xC1P L\xDD": "ANTI-FRAUD COMMITMENT & LEGAL RESPONSIBILITY",
  "Cam k\u1EBFt t\xE1c ph\u1EA9m g\u1EEDi ph\xE1t h\xE0nh l\xE0 t\xE1c ph\u1EA9m nguy\xEAn b\u1EA3n, t\u1EF1 s\xE1ng t\u1EA1o, kh\xF4ng sao ch\xE9p/nh\xE1i l\u1EA1i v\xE0 tu\xE2n th\u1EE7 \u0111\xFAng Lu\u1EADt S\u1EDF h\u1EEFu tr\xED tu\u1EC7.": "You commit that the submitted work is original and self-created, not copied/imitated, and complies with Intellectual Property law.",
  "C\u1EA3m \u01A1n b\u1EA1n.": "Thank you.",
  "C\u1EA3m \u01A1n b\u1EA1n. B\u1ED9 ph\u1EADn AR c\u1EE7a VIEENT s\u1EBD ki\u1EC3m tra v\xE0 x\xE1c nh\u1EADn.": "Thank you. VIEENT's AR team will review and confirm.",
  "C\u1EA7n \u0111i\u1EC1n \xEDt nh\u1EA5t": "Fill in at least",
  "C\u1EA7n \u0111i\u1EC1n \xEDt nh\u1EA5t {0} m\u1EE5c trong c\xE1c ph\u1EA7n Promo / \u0110\u1ECBnh h\u01B0\u1EDBng / Thi\u1EBFt k\u1EBF (lo\u1EA1i d\u1EF1 \xE1n Pitching).": "Fill in at least {0} items among the Promo / Direction / Design sections (Pitching projects).",
  "c\u1EA5p ph\xE9p {0}": "license {0}",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Pitching c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.": "Only {0} days left \u2014 Pitching projects must be submitted at least 14 days ahead.",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 d\u1EF1 \xE1n ch\u1EC9 ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.": "Only {0} working days left \u2014 release-only projects must be submitted at least 4 working days ahead.",
  "Ch\u1EC9 ph\xE1t h\xE0nh / Only deliver": "Release only / Only deliver",
  "Ch\u1EC9 ph\xE1t h\xE0nh / ph\xE2n ph\u1ED1i (kh\xF4ng Pitching)": "Release / distribution only (no Pitching)",
  "Chi ti\u1EBFt t\u1EEBng track ({0})": "Track details ({0})",
  "Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n": "Copyright policy",
  "Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n & quy \u0111\u1ECBnh th\u1EDDi gian g\u1EEDi d\u1EF1 \xE1n (b\u1EA5m \u0111\u1EC3 xem)": "Copyright policy & project submission deadlines (click to view)",
  "Ch\xEDnh th\u1EE9c": "Final",
  "Cho bi\u1EBFt ch\u1EE9c v\u1ECB c\u1EE7a b\u1EA1n: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129, qu\u1EA3n l\xFD, nh\u1EA1c s\u0129, ...": "State your position: artist representative, artist's label, manager, composer, ...",
  'Ch\u1ECDn "Lo\u1EA1i d\u1EF1 \xE1n" \u1EDF tr\xEAn': 'Choose "Project type" above',
  "Ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi.": "Choose a project type to check the submission deadline.",
  "Ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi d\u1EF1 \xE1n.": "Choose a release date to check the submission deadline.",
  "Ch\u1EE7 s\u1EDF h\u1EEFu k\xFD \u0111i\u1EC7n t\u1EED: nh\u1EADp \u0111\u1EE7 h\u1ECD t\xEAn v\xE0 email h\u1EE3p l\u1EC7, ho\u1EB7c \u0111\u1EC3 tr\u1ED1ng c\u1EA3 hai.": "Rights-owner e-signature: enter a full name and a valid email, or leave both empty.",
  "Ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn \u0111i\u1EC7n t\u1EED": "Rights owner's electronic confirmation",
  "Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email x\xE1c nh\u1EADn t\u1EDBi {0} \u2014 AR s\u1EBD g\u1EEDi l\u1EA1i.": "Could not send the confirmation email to {0} \u2014 AR will resend it.",
  "Ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c \u0111\u1EE7 file v\xE0o Drive (": "Not all files could be saved to Drive (",
  "Ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c):": "Your position / role (required):",
  "Ch\u1EE9c v\u1EE5:": "Position:",
  "clip / h\xECnh h\u1EADu tr\u01B0\u1EDDng thu \xE2m, quay MV": "clips / behind-the-scenes photos of recording and MV shooting",
  "C\xF3 l\u1ED7i khi t\u1EA1o file PDF. Vui l\xF2ng th\u1EED l\u1EA1i.": "An error occurred while creating the PDF. Please try again.",
  "C\xF3 th\u1EDDi h\u1EA1n": "Limited term",
  "C\xF2n": "Remaining",
  "C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n Pitching (t\u1ED1i thi\u1EC3u 14 ng\xE0y).": "{0} days left \u2014 meets the Pitching deadline (at least 14 days).",
  "C\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c).": "{0} working days left \u2014 meets the deadline (at least 4 working days).",
  "c\u1EE7a VIEENT": "of VIEENT",
  "c\u1EE7a VIEENT \u2014 khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c g\u1EAFn v\xE0o s\u1EA3n ph\u1EA9m n\xE0y.": "of VIEENT \u2014 the declaration will be attached to this product.",
  "\u0110\xE3 \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn c\xE1c th\xF4ng tin tr\xEAn, ch\u1EC9 nh\u1EB1m x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.": "You agreed that VIEENT records the information above, solely to identify the person making the declaration.",
  "\u0110\xE3 g\u1EEDi khai b\xE1o": "Declaration sent",
  "\u0110\xE3 g\u1EEDi link x\xE1c nh\u1EADn t\u1EDBi {0}. Khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c AR x\xE1c nh\u1EADn sau khi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn.": "A confirmation link has been sent to {0}. The declaration will be confirmed by AR after the rights owner confirms.",
  "\u0110\xC3 G\u1EECI M\xC3": "CODE SENT",
  "\u0110\xE3 g\u1EEDi m\xE3 6 s\u1ED1 t\u1EDBi": "A 6-digit code has been sent to",
  "\u0110\xE3 g\u1EEDi m\u1ED9t b\u1EA3n sao ch\xE9p khai b\xE1o \u0111\u1EBFn h\xF2m th\u01B0 {0}. Vui l\xF2ng ki\u1EC3m tra h\xF2m th\u01B0 c\u1EE7a b\u1EA1n.": "A copy of the declaration has been sent to {0}. Please check your inbox.",
  "\u0110\xE3 hu\u1EF7": "Cancelled",
  "\u0110\xE3 hu\u1EF7 t\u1EA3i l\xEAn.": "Upload cancelled.",
  "\u0110\xE3 kh\xF4i ph\u1EE5c b\u1EA3n nh\xE1p t\u1EEB l\u1EA7n \u0111i\u1EC1n tr\u01B0\u1EDBc tr\xEAn thi\u1EBFt b\u1ECB n\xE0y.": "Restored the draft from your last visit on this device.",
  "\u0110\xE3 k\xFD": "Signed",
  "\u0110\xC3 K\xDD": "SIGNED",
  "\u0110\xE3 k\xFD & x\xE1c minh": "Signed & verified",
  "\u0110\xE3 l\u01B0u th\xF4ng tin ph\xE1t h\xE0nh": "Release information saved",
  "\u0110\xC3 M\u1EDE": "OPENED",
  "\u0110\xE3 x\xE1c nh\u1EADn email c\u0169. Khai b\xE1o m\u1EDBi d\u01B0\u1EDBi \u0111\xE2y s\u1EBD": "Your previous email has been confirmed. The new declaration below will",
  "D\xE1n link Drive ch\u1EE9a \u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng, ho\u1EB7c ghi r\xF5 \u0111\xE3 g\u1EEDi cho ai": "Paste a Drive link with screenshots of messages / emails / contract, or state who it was sent to",
  "\u0110ang b\u1EADt h\u01B0\u1EDBng d\u1EABn: ch\u1EEF \u0111\u1ECF trong \xF4 l\xE0 g\u1EE3i \xFD c\u1EA7n \u0111i\u1EC1n.": "Guide is on: red text in a box is a hint for what to fill in.",
  "\u0110ang ch\u1EDD t\u1EDBi l\u01B0\u1EE3t\u2026": "Waiting for your turn\u2026",
  "\u0110ang ghi nh\u1EADn\u2026": "Recording\u2026",
  "\u0110ang g\u1EEDi\u2026": "Sending\u2026",
  "\u0110ang ki\u1EC3m tra\u2026": "Checking\u2026",
  "\u0110ang l\u01B0u l\xEAn h\u1EC7 th\u1ED1ng & g\u1EEDi email\u2026 (v\xE0i gi\xE2y)": "Saving to the system & sending email\u2026 (a few seconds)",
  "\u0110ang l\u01B0u\u2026": "Saving\u2026",
  "\u0110ang t\u1EA3i\u2026": "Loading\u2026",
  "\u0110ang t\u1EA1o file PDF\u2026": "Creating the PDF\u2026",
  "\u0110ang t\u1EA1o PDF v\xE0 file Word, v\xE0 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m\u2026": "Creating the PDF and Word files, and saving them to the product's Drive folder\u2026",
  "\u0110ang x\xE1c nh\u1EADn\u2026": "Confirming\u2026",
  "\u0110ang x\u1EED l\xFD\u2026": "Processing\u2026",
  "D\xE0nh cho c\xE1c d\u1EF1 \xE1n mu\u1ED1n Pitching Playlist/Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng v\xE0 nh\u1EADn h\u1ED7 tr\u1EE3 \u0111\u1ED3ng h\xE0nh truy\u1EC1n th\xF4ng t\u1EEB VIEENT.": "For projects that want Playlist/Banner pitching on the platforms and communications support from VIEENT.",
  "\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n": "all 3 rights",
  "\u0110\xE2y l\xE0 b\u1EA3n demo: d\u1EEF li\u1EC7u \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 ki\u1EC3m tra.": "This is a demo: data is saved for testing.",
  "\u0110\xE2y l\xE0 th\xF4ng tin b\u1EA1n \u0111\xE3 g\u1EEDi. B\u1EA1n c\xF3 th\u1EC3 xem, s\u1EEDa, t\u1EA3i l\u1EA1i file r\u1ED3i b\u1EA5m L\u01B0u thay \u0111\u1ED5i.": "This is the information you submitted. You can view it, edit it, re-upload files, then press Save changes.",
  "\u0111\u1EC3 bi\u1EBFt c\u1EA7n \u0111i\u1EC1n th\xEAm ph\u1EA7n n\xE0o.": "to see which sections still need to be filled in.",
  "\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 vui l\xF2ng l\u01B0u \xFD c\xE1c m\u1ED1c th\u1EDDi gian sau:": "To ensure the best release plan and promotion support, please note the following deadlines:",
  "\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t.": "To ensure the best release plan and promotion support.",
  "\u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.": "to remedy the consequences.",
  "\u0111\u1EC3 ph\xE1t h\xE0nh": "to release",
  "\u0110\u1EBFn {0}": "Until {0}",
  "\u0110\u1EBFn ng\xE0y": "Until",
  "\u0110i\u1EC1n link lyric ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t \u1EDF \u0111\xE2y": "Enter a lyrics link or paste the full lyrics here",
  "\u0110i\u1EC1n th\xEAm th\u1EC3 lo\u1EA1i, l\u1EDDi b\xE0i h\xE1t, ng\xE0y gi\u1EDD ph\xE1t h\xE0nh, t\u1EA3i file audio / artwork\u2026": "Add genres, lyrics, release date & time, upload the audio / artwork files\u2026",
  "\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng": "Terms of use",
  "\u0110\u1ECBnh d\u1EA1ng ng\xE0y": "Date format",
  "\u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung": "Content direction",
  "\u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:": "The Partner must fully and accurately declare the related parties + the specific ownership term for the 3 groups of rights:",
  "\u0110\u1ED1i t\xE1c ch\u1ECDn ch\u1EC9 ph\xE1t h\xE0nh: kh\xF4ng c\xF3 t\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0111\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung hay thi\u1EBFt k\u1EBF.": "The partner chose release only: no promo assets, content direction or design.",
  "\u0110\u1ED1i v\u1EDBi c\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, vui l\xF2ng g\u1EEDi k\xE8m x\xE1c nh\u1EADn t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu: \u1EA3nh ch\u1EE5p m\xE0n h\xECnh tin nh\u1EAFn / email ho\u1EB7c h\u1EE3p \u0111\u1ED3ng.": "For licensed rights, please attach confirmation from the owner: a screenshot of messages / emails, or the contract.",
  "\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%:": "For products NOT 100% owned:",
  "\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%: \u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:": "For products NOT 100% owned: the Partner must fully and accurately declare the related parties + the specific ownership term for the 3 groups of rights:",
  "\u0110\xF3ng": "Close",
  "D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching)": "Release / distribution only (no Pitching)",
  "D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching): tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.": "Release / distribution only (no Pitching): at least 4 working days ahead.",
  "D\u1EF1 \xE1n G\u1EA5p (Ph\xE1t h\xE0nh trong 24 - 48h)": "Urgent project (release within 24 - 48h)",
  "D\u1EF1 \xE1n g\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h)": "Urgent project (release within 24\u201348h)",
  "D\u1EF1 \xE1n G\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h): TikTok t\u1ED1i thi\u1EC3u 24h \xB7 Zing MP3 t\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2 \u2013 Th\u1EE9 5) \xB7 Meta (Facebook/Instagram) t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Urgent project (release within 24\u201348h): TikTok at least 24h \xB7 Zing MP3 at least 48h (Monday \u2013 Thursday only) \xB7 Meta (Facebook/Instagram) at least 4 days.",
  "D\u1EF1 \xE1n g\u1EA5p: th\u1EDDi h\u1EA1n t\xF9y n\u1EC1n t\u1EA3ng \u2014 TikTok \u2265 24h, Zing MP3 \u2265 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2\u2013Th\u1EE9 5), Meta \u2265 04 ng\xE0y.": "Urgent project: deadline depends on the platform \u2014 TikTok \u2265 24h, Zing MP3 \u2265 48h (Mon\u2013Thu only), Meta \u2265 4 days.",
  "D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Pitching & communications support project",
  "(ch\u01B0a \u0111\u1EB7t t\xEAn)": "(unnamed)",
  "b\xE0i": "songs",
  "\u25B2 Thu g\u1ECDn": "\u25B2 Collapse",
  "\u25BC M\u1EDF": "\u25BC Expand",
  "B\xE0i g\u1ED1c (kh\xF3a theo ph\u1EA7n Th\xF4ng tin chung)": "Original (locked to the shared information section)",
  "T\xEAn album / EP *": "Album / EP name *",
  "Lo\u1EA1i *": "Type *",
  "Artwork c\u1EE7a album": "Album artwork",
  "Link artwork c\u1EE7a album": "Album artwork link",
  "Artwork, ng\xE0y v\xE0 gi\u1EDD ph\xE1t h\xE0nh \xE1p d\u1EE5ng cho m\u1ECDi b\xE0i trong album.": "Artwork, release date and time apply to every song in the album.",
  "+ Th\xEAm b\xE0i v\xE0o album": "+ Add a song to this album",
  "T\xE1ch album (m\u1ECDi b\xE0i th\xE0nh Single)": "Split album (every song becomes a Single)",
  "Gom th\xE0nh album": "Group into an album",
  "G\u1EE1 kh\u1ECFi album (th\xE0nh Single)": "Remove from album (becomes a Single)",
  "C\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u1EDF ph\xEDa tr\xEAn (ch\u01B0a thu\u1ED9c album n\xE0o) \u0111\u1EC3 gom th\xE0nh album.": "You need at least 2 songs above (not already in an album) to group them into an album.",
  "Label": "Label",
  "Nh\u1EADp nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc": "Import many versions at once",
  "(Excel ho\u1EB7c d\xE1n v\u0103n b\u1EA3n)": "(Excel or pasted text)",
  "Kho nh\u1EA1c th\u01B0\u1EDDng c\xF3 r\u1EA5t nhi\u1EC1u b\xE0i \u2014 h\xE3y d\xF9ng file Excel m\u1EABu ho\u1EB7c d\xE1n v\u0103n b\u1EA3n \u1EDF \u0111\xE2y thay v\xEC nh\u1EADp tay t\u1EEBng b\xE0i.": "A music stock usually has many songs \u2014 use the Excel template or paste text here instead of typing each song by hand.",
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. Nh\u1EADp t\u1EEB file Excel ho\u1EB7c v\u0103n b\u1EA3n s\u1EBD t\u1EF1 \u0111i\u1EC1n c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF ph\u1EA7n b\xEAn d\u01B0\u1EDBi.": "Optional. Importing an Excel file or text fills the derivative versions in the section below.",
  "Th\xF4ng tin chung (b\xE0i g\u1ED1c & m\u1EB7c \u0111\u1ECBnh cho c\xE1c b\u1EA3n)": "Shared information (original song & defaults for all versions)",
  "M\u1EB7c \u0111\u1ECBnh cho m\u1ECDi b\u1EA3n ph\xE1i sinh": "Defaults for every derivative version",
  "M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung. M\u1ED7i b\u1EA3n l\xE0 m\u1ED9t Single \u2014 b\u1EA5m \u201CGom th\xE0nh album\u201D \u1EDF cu\u1ED1i b\u1EA3n \u0111\u1EC3 gom c\xE1c b\xE0i ph\xEDa tr\xEAn th\xE0nh EP / Album.": "Each click adds a version below, pre-filled with the song name and the shared information. Every version is a Single \u2014 press \u201CGroup into an album\u201D at the foot of a version to group the songs above it into an EP / Album.",
  "B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF ph\u1EA7n Th\xF4ng tin chung": "This version belongs to a DIFFERENT original than the one in the shared information section",
  "Album {0}: vui l\xF2ng nh\u1EADp t\xEAn album / EP.": "Album {0}: please enter the album / EP name.",
  "Album {0}: link artwork ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Album {0}: the artwork link must start with http:// or https://.",
  "Album / EP": "Album / EP",
  "Album g\u1ED1c": "Original album",
  "(n\u1EBFu b\xE0i g\u1ED1c ph\xE1t h\xE0nh theo album \u2014 m\u1ED7i b\xE0i v\u1EABn c\xF3 th\xF4ng tin b\xE0i g\u1ED1c ri\xEAng b\xEAn d\u01B0\u1EDBi)": "(if the original was released as an album \u2014 each song still has its own original information below)",
  "UPC c\u1EE7a album g\u1ED1c": "UPC of the original album",
  "Link Spotify c\u1EE7a album g\u1ED1c": "Spotify link of the original album",
  "Th\xEAm s\u1EA3n ph\u1EA9m:": "Add a product:",
  "EP \u2014 nhi\u1EC1u b\xE0i": "EP \u2014 several songs",
  "Album \u2014 nhi\u1EC1u b\xE0i": "Album \u2014 several songs",
  "Single: m\u1ED9t b\xE0i g\u1ED1c + b\u1EA3n ph\xE1i sinh c\u1EE7a n\xF3. EP / Album: m\u1ED9t kh\u1ED1i chung (t\xEAn, artwork, ng\xE0y gi\u1EDD) v\xE0 c\xE1c b\xE0i b\xEAn trong, m\u1ED7i b\xE0i c\xF3 b\xE0i g\u1ED1c ri\xEAng.": "Single: one original + its derivative. EP / Album: one shared block (name, artwork, date and time) with the songs inside, each song with its own original.",
  "D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh": "Post-release communications project",
  "D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh: g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Post-release communications project: submit at least 04 days before the release date.",
  "D\xE0nh cho d\u1EF1 \xE1n c\u1EA7n VIEENT h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng sau khi s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh (kh\xF4ng Pitching tr\u01B0\u1EDBc ph\xE1t h\xE0nh).": "For projects that need VIEENT's communications support after the product is released (no Pitching before release).",
  "D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng: tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.": "Pitching & communications support project: at least 14 days ahead.",
  "D\u1EEF li\u1EC7u s\u1EA3n ph\u1EA9m (Metadata)": "Product data (Metadata)",
  "Email c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c \u2014 b\u1EA3n ghi nh\u1EADn khai b\xE1o s\u1EBD g\u1EEDi v\u1EC1 \u0111\xE2y):": "Your email (required \u2014 the declaration receipt will be sent here):",
  "Email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o": "Email used for the declaration",
  "Email li\xEAn h\u1EC7": "Contact email",
  "Email li\xEAn h\u1EC7 kh\xF4ng h\u1EE3p l\u1EC7.": "The contact email is not valid.",
  "File h\xECnh": "Artwork file",
  "File h\xECnh thi\u1EBFt k\u1EBF": "Design artwork file",
  "File PDF \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i xu\u1ED1ng thi\u1EBFt b\u1ECB c\u1EE7a b\u1EA1n.": "The PDF file has been downloaded to your device.",
  "file PSD (Zing t\u1EF1 resize theo chu\u1EA9n hi\u1EC3n th\u1ECB)": "PSD file (Zing resizes it automatically to its display standard)",
  "File s\u1EA3n ph\u1EA9m": "Product files",
  "FORM KHAI B\xC1O": "DECLARATION FORM",
  "Ghi ch\xFA / l\u01B0u \xFD th\xEAm\u2026": "Notes / additional remarks\u2026",
  "Ghi ch\xFA quy\u1EC1n: {0}": "Rights note: {0}",
  "Ghi ch\xFA th\xEAm / Note": ["Additional note / Note", true],
  "Ghi ch\xFA th\xEAm cho track n\xE0y:": "Additional note for this track:",
  "Gi\u1EA3i th\xEDch": "Explanation",
  "Gi\u1EDD ph\xE1t h\xE0nh": "Release time",
  "gi\u1ED1ng ph\u1EA7n chung": "same as the general part",
  "G\xF5 t\xEAn h\xE3ng \u0111\u0129a (ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)": "Type the label name (or the artist name if there is no label)",
  "G\u1EEDi khai b\xE1o": "Submit declaration",
  "G\u1EEDi m\xE3 x\xE1c nh\u1EADn 6 s\u1ED1 t\u1EDBi {0}": "Send a 6-digit confirmation code to {0}",
  "G\u1EEDi m\xE3 x\xE1c nh\u1EADn v\u1EC1 email c\u0169": "Send a confirmation code to the old email",
  "G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c": "Submit at least 4 working days ahead",
  "G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y": "Submit at least 14 days ahead",
  "H\xE3y nh\u1EADp email b\u1EA1n \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o \u0111\u1EC3 x\xE1c nh\u1EADn khai b\xE1o tr\u01B0\u1EDBc. Email \u0111\xE3 s\u1EED d\u1EE5ng l\xE0": "Please enter the email you used for the previous declaration to confirm it first. The email used is",
  "H\u1EC7 th\u1ED1ng nh\u1EADn ra s\u1EA3n ph\u1EA9m": "The system recognised the product",
  "H\xECnh profile DSP": "DSP profile picture",
  "H\u1ECD v\xE0 t\xEAn ng\u01B0\u1EDDi \u0111i\u1EC1n form": "Name of the person filling in the form",
  "Ho\u1EB7c t\u1EA3i l\xEAn \u1EA3nh ch\u1EE5p minh ch\u1EE9ng (n\u1EBFu c\xF3)": "Or upload a screenshot as proof (if any)",
  "H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi": "Copyright declaration guide \xB7 New song",
  "H\u01B0\u1EDBng d\u1EABn nh\u1EADp metadata theo SPOTIFY": "Spotify metadata entry guide",
  "\u24D8 H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi": "\u24D8 Copyright declaration guide \xB7 New song",
  "\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha": "\u24D8 If you do not receive the declaration receipt by email, you can contact your partner manager directly for help.",
  "IP: {0}  \xB7  V\u1ECB tr\xED g\u1EA7n \u0111\xFAng (theo IP): {1}": "IP: {0}  \xB7  Approximate location (by IP): {1}",
  "K\u1EBF ho\u1EA1ch truy\u1EC1n th\xF4ng": "Communications plan",
  "Khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc m\u1EDBi": "Copyright declaration for a new song",
  "khai b\xE1o c\u0169 (b\u1EA3n c\u0169 v\u1EABn \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).": "previous declaration (the old one is kept for reference).",
  "Khai b\xE1o m\u1EDBi \u0111\xE3 thay th\u1EBF khai b\xE1o c\u0169 c\u1EE7a b\xE0i h\xE1t (b\u1EA3n c\u0169 \u0111\u01B0\u1EE3c l\u01B0u l\u1EA1i \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).": "The new declaration replaced the song's previous declaration (the old one is kept for reference).",
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. \u0110\u1EC3 tr\u1ED1ng = gi\u1ED1ng th\xF4ng tin chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF.": "Optional. Leave empty = same as the general information above. Click a track to open it.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send. Please try again.",
  "Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c": "Could not upload",
  "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c PDF: ": "Could not create the PDF: ",
  "kh\xF4ng x\xE1c \u0111\u1ECBnh": "unknown",
  "K\xFD b\u1EDFi {0} ({1} \u2014 email do ng\u01B0\u1EDDi k\xFD t\u1EF1 nh\u1EADp, ch\u01B0a x\xE1c minh b\u1EB1ng m\xE3)": "Signed by {0} ({1} \u2014 email typed in by the signer, not verified by a code)",
  "Label / H\xE3ng \u0111\u0129a *": ["Label *", true],
  "L\u1ECBch s\u1EED v\u0103n b\u1EA3n (Document history)": "Document history",
  "Li\xEAn h\u1EC7: {0}": "Contact: {0}",
  "Link c\u1EE7a b\u1EA1n": "Your link",
  "Link \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin ph\xE1t h\xE0nh v\xE0 t\u1EA3i th\xEAm file": "Link to come back, view / edit the release information and upload more files",
  "Link kh\xF4ng h\u1EE3p l\u1EC7": "Invalid link",
  "Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3 \u2014 Drive, email, h\u1EE3p \u0111\u1ED3ng\u2026):": "Proof link from the rights owner (if any \u2014 Drive, email, contract\u2026):",
  "Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3):": "Proof link from the rights owner (if any):",
  "Link n\xE0y kh\xF4ng \u0111\xFAng ho\u1EB7c \u0111\xE3 b\u1ECB thay \u0111\u1ED5i. Vui l\xF2ng xin l\u1EA1i link t\u1EEB VIEENT.": "This link is incorrect or has been changed. Please ask VIEENT for a new link.",
  "Link profile ngh\u1EC7 s\u0129 tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1": "Artist profile links on digital music platforms",
  "Link sound demo ph\u1EA3i l\xE0 \u0111\u01B0\u1EDDng link b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The sound demo link must be a URL starting with http:// or https://.",
  "Lo\u1EA1i {0}": "Type {0}",
  "Lo\u1EA1i d\u1EF1 \xE1n *": "Project type *",
  "Lo\u1EA1i d\u1EF1 \xE1n \u0111\xE3 ch\u1ECDn": "Selected project type",
  "Lo\u1EA1i h\xECnh": "Type",
  "Lo\u1EA1i h\xECnh / Type *": ["Type *", true],
  "L\u1ED7i {0}": "Error {0}",
  "L\u1EDDi b\xE0i h\xE1t": "Lyrics",
  "L\u1EDDi b\xE0i h\xE1t / Lyrics": ["Lyrics", true],
  "L\u1EDDi: {0}": "Lyrics: {0}",
  "L\u01B0u link n\xE0y \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin v\xE0 t\u1EA3i th\xEAm file b\u1EA5t c\u1EE9 l\xFAc n\xE0o.": "Save this link to come back, view / edit the information and upload more files at any time.",
  "L\u01B0u thay \u0111\u1ED5i": "Save changes",
  "L\u01B0u \xFD:": "Note:",
  "L\u01B0u \xFD: ": "Note: ",
  "L\u01B0u \xFD: b\u1EA3n PDF ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c l\xEAn h\u1EC7 th\u1ED1ng \u2014 vui l\xF2ng gi\u1EEF l\u1EA1i file v\u1EEBa t\u1EA3i v\xE0 g\u1EEDi cho AR n\u1EBFu \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u.": "Note: the PDF could not be saved to the system \u2014 please keep the file you just downloaded and send it to AR if asked.",
  "L\xFD do thay \u0111\u1ED5i khai b\xE1o:": "Reason for changing the declaration:",
  "L\xFD do th\u1EF1c hi\u1EC7n d\u1EF1 \xE1n, th\xF4ng \u0111i\u1EC7p ch\xEDnh, c\u1EA3m x\xFAc mong mu\u1ED1n mang \u0111\u1EBFn cho ng\u01B0\u1EDDi nghe.": "Why the project is made, the main message, the feeling it should bring to listeners.",
  "L\xFD do xo\xE1 khai b\xE1o c\u0169": "Reason for deleting the previous declaration",
  "Lyrics (c\xF3)": "Lyrics (provided)",
  "M\xE3 v\u0103n b\u1EA3n": "Document code",
  "master plan / timeline, n\u1EBFu c\xF3": "master plan / timeline, if any",
  "Master Rights (Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)": ["Master Rights (Recording rights)", true],
  "M\u1EA5t k\u1EBFt n\u1ED1i. Vui l\xF2ng th\u1EED l\u1EA1i.": "Connection lost. Please try again.",
  "M\xE0u s\u1EAFc \xE2m nh\u1EA1c, ch\u1EA5t li\u1EC7u / k\u1EF9 thu\u1EADt s\u1EA3n xu\u1EA5t, s\u1EF1 th\u1EED nghi\u1EC7m ho\u1EB7c pha tr\u1ED9n phong c\xE1ch.": "Musical colour, materials / production techniques, experiments or blends of styles.",
  "Metadata b\u1ED5 sung / Extra metadata": ["Extra metadata", true],
  "Minh ch\u1EE9ng quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p: ": "Proof of licensed rights: ",
  "minh ch\u1EE9ng: {0}": "proof: {0}",
  "M\u1EDF form khai b\xE1o b\u1EA3n quy\u1EC1n": "Open the copyright declaration form",
  "M\u1EDF ra \u0111\u1EC3 \u0111i\u1EC1n quy\u1EC1n ri\xEAng cho track n\xE0y n\u1EBFu kh\xE1c ph\u1EA7n x\xE1c nh\u1EADn chung (quy\u1EC1n s\u1EDF h\u1EEFu / c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng, th\u1EDDi h\u1EA1n). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC kh\xF4ng c\u1EA7n m\u1EDF.": "Open to fill in separate rights for this track if they differ from the general confirmation (ownership / license, platforms, term). Tracks that match the general part do not need to be opened.",
  "m\u1ECDi n\u1EC1n t\u1EA3ng": "all platforms",
  "M\u1ED7i track m\u1EB7c \u0111\u1ECBnh gi\u1ED1ng ph\u1EA7n chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF v\xE0 \u0111i\u1EC1n ri\xEAng n\u1EBFu track \u0111\xF3 kh\xE1c.": "Each track defaults to the general part above. Click a track to open it and fill in separately if it differs.",
  "m\u1ED9t s\u1ED1": "some",
  "M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn": "Some platforms by agreement",
  "m\u1EE5c c\u1EA7n s\u1EEDa (b\u1EA5m v\xE0o t\u1EEBng m\u1EE5c \u0111\u1EC3 \u0111\u1EBFn ch\u1ED7 c\u1EA7n s\u1EEDa):": "items to fix (click an item to go to it):",
  "M\u1EE5c \u0111\xEDch:": "Purpose:",
  "m\u1EE5c \u1EDF c\xE1c ph\u1EA7n b\xEAn d\u01B0\u1EDBi (hi\u1EC7n \u0111\xE3 \u0111i\u1EC1n": "items in the sections below (currently filled",
  "M\u1EE5c ti\xEAu v\xE0 \xFD \u0111\u1ECBnh": "Goals and intent",
  "M\xFAi gi\u1EDD m\xE1y: {0}  \xB7  M\xE0n h\xECnh: {1}": "Device time zone: {0}  \xB7  Screen: {1}",
  "N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:": "Licensed platforms:",
  "N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)": "Which platforms? (e.g. Spotify, Zing MP3)",
  "n\u1EC1n t\u1EA3ng: {0}": "platforms: {0}",
  "n\u1EBFu c\xF3": "if any",
  "N\u1EBFu m\u1ED9t track c\xF3 ch\u1EE7 s\u1EDF h\u1EEFu, quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng ho\u1EB7c th\u1EDDi h\u1EA1n kh\xE1c v\u1EDBi ph\u1EA7n x\xE1c nh\u1EADn chung \u1EDF tr\xEAn, h\xE3y ghi r\xF5 \u1EDF \xF4 c\u1EE7a track \u0111\xF3 (v\xED d\u1EE5: track 3 l\xE0 beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC \u0111\u1EC3 tr\u1ED1ng.": "If a track has a different owner, licensed rights, platforms or term than the general confirmation above, state it in that track's box (e.g. track 3 is a beat bought from producer X, licensed only until 12/2027). Leave empty for tracks that match the general part.",
  "n\u1EBFu ngh\u1EC7 s\u0129 mu\u1ED1n c\u1EADp nh\u1EADt h\xECnh profile tr\u01B0\u1EDBc khi ra m\u1EAFt": "if the artist wants to update the profile picture before the launch",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: vui l\xF2ng ch\u1ECDn c\u1EA3 ng\xE0y b\u1EAFt \u0111\u1EA7u v\xE0 ng\xE0y k\u1EBFt th\xFAc.": "Posting term: please choose both a start date and an end date.",
  "Ng\xE0y g\u1EEDi": "Date sent",
  "Ng\xE0y g\u1EEDi:": "Date sent:",
  "ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu": "immediately take down the product, suspend the cooperation and deduct revenue",
  "Ng\xE0y ph\xE1t h\xE0nh": "Release date",
  "Ng\xE0y ph\xE1t h\xE0nh {0} \u0111\xE3 qua. B\u1EA1n v\u1EABn c\xF3 th\u1EC3 g\u1EEDi, nh\u01B0ng h\xE3y ki\u1EC3m tra l\u1EA1i ng\xE0y ph\xE1t h\xE0nh.": "The release date {0} has passed. You can still submit, but please double-check the release date.",
  "Ng\xE0y ph\xE1t h\xE0nh *": "Release date *",
  "Ng\xE0y ph\xE1t h\xE0nh ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n g\u1EEDi t\u1ED1i thi\u1EC3u. Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn \u0111\xE3 hi\u1EC3u \u1EDF m\u1EE5c Th\u1EDDi gian ph\xE1t h\xE0nh.": "The release date does not meet the minimum submission deadline. Please tick the acknowledgement in the Release timing section.",
  "Ng\xE0y ph\xE1t h\xE0nh demo TikTok": "TikTok demo release date",
  "Ng\xE0y ph\xE1t h\xE0nh: {0}": "Release date: {0}",
  "Ngh\u1EC7 s\u0129": "Artist",
  "Ngh\u1EC7 s\u0129 \u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y \u2014 kh\xF4ng b\u1EAFt bu\u1ED9c \u0111i\u1EC1n l\u1EA1i (v\u1EABn c\xF3 th\u1EC3 th\xEAm / \u0111\u1ED5i link).": "The artist has released with VIEENT before \u2014 no need to fill in again (you can still add / change links).",
  "Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist": ["Featuring artist", true],
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)": "Main artist",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist": ["Main artist", true],
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist *": ["Main artist *", true],
  "Ngh\u1EC7 s\u0129: {0}": "Artist: {0}",
  "Nghi\xEAm c\u1EA5m m\u1ECDi h\xE0nh vi khai b\xE1o gi\u1EA3 m\u1EA1o, gian l\u1EADn ho\u1EB7c cung c\u1EA5p th\xF4ng tin/t\xE0i li\u1EC7u sai s\u1EF1 th\u1EADt.": "Any false or fraudulent declaration, or providing untrue information/documents, is strictly prohibited.",
  "Ng\u01B0\u1EDDi g\u1EEDi": "Sender",
  "Ng\u01B0\u1EDDi g\u1EEDi:": "Sender:",
  "Ng\u01B0\u1EDDi mix b\u1EA3n ghi.": "The person who mixed the recording.",
  "Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer": ["Mixer", true],
  "Ng\u01B0\u1EDDi s\u1EA3n xu\u1EA5t \xE2m nh\u1EA1c (h\xF2a \xE2m ph\u1ED1i kh\xED) c\u1EE7a b\u1EA3n ghi.": "The music producer (arranger) of the recording.",
  "Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi (Th\u01A1): {0}": "Lyricist (poem): {0}",
  "Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist": ["Lyricist", true],
  "Nh\xE0 s\u1EA3n xu\u1EA5t / Producer": ["Producer", true],
  "Nh\u1EA1c C\u1EE7a Tui (NCT)": "Nhac Cua Tui (NCT)",
  "Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.": "Enter seconds (e.g. 75) or minutes:seconds (e.g. 1:15 or 01:15) \u2014 the system converts it to seconds when you click outside the box.",
  "Nh\u1EADp t\xEAn th\u1EADt (h\u1ECD v\xE0 t\xEAn) ho\u1EB7c \xEDt nh\u1EA5t 2 ch\u1EEF, m\u1ED7i ch\u1EEF t\u1EEB 2 k\xFD t\u1EF1 tr\u1EDF l\xEAn. Nhi\u1EC1u ng\u01B0\u1EDDi: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.": "Enter a real name (first and last name), or at least 2 words of 2+ characters each. Several people: separate them with commas.",
  "Nh\u1EEFng suy ngh\u0129, c\u1EA3m x\xFAc, c\xE2u chuy\u1EC7n truy\u1EC1n c\u1EA3m h\u1EE9ng g\u1EEDi g\u1EAFm trong t\xE1c ph\u1EA9m.": "The thoughts, feelings and inspiring stories put into the work.",
  "Performing Rights (Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)": ["Performing Rights (Performer / Artist rights)", true],
  "Ph\u1EA7n n\xE0y \xE1p d\u1EE5ng chung cho t\u1EA5t c\u1EA3 c\xE1c track trong {0}. Track n\xE0o kh\xE1c th\xEC ghi ch\xFA ri\xEAng \u1EDF cu\u1ED1i m\u1EE5c.": "This section applies to all tracks in this {0}. Note any track that differs separately at the end of the section.",
  "Ph\xE1t h\xE0nh chu\u1EA9n quy tr\xECnh, k\u1EF9 thu\u1EADt v\xE0 \u0111\u1EA3m b\u1EA3o \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh.": "Release that follows the proper process and technical standards, on the right release date.",
  "Phong c\xE1ch & c\xE1ch ti\u1EBFp c\u1EADn": "Style & approach",
  "Pitching & h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Pitching & communications support",
  "Preview Time (gi\xE2y)": "Preview Time (seconds)",
  "Publishing Rights (Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)": ["Publishing Rights (Composition rights)", true],
  "Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan": "the Partner bears full legal responsibility and pays all related compensation costs",
  "Quy\u1EC1n B\u1EA3n ghi": ["Master Rights", true],
  "Quy\u1EC1n Bi\u1EC3u di\u1EC5n": ["Performing Rights", true],
  "Quy\u1EC1n c\u1EE7a ng\u01B0\u1EDDi bi\u1EC3u di\u1EC5n (ca s\u0129, nh\u1EA1c c\xF4ng): quy\u1EC1n \u0111\u1ED1i v\u1EDBi ph\u1EA7n tr\xECnh di\u1EC5n c\xF3 trong b\u1EA3n ghi \u2014 \u0111\u01B0\u1EE3c n\xEAu t\xEAn, b\u1EA3o v\u1EC7 s\u1EF1 to\xE0n v\u1EB9n c\u1EE7a ph\u1EA7n bi\u1EC3u di\u1EC5n, v\xE0 cho ph\xE9p / nh\u1EADn th\xF9 lao khi b\u1EA3n ghi \u0111\u01B0\u1EE3c khai th\xE1c.": "Performer's rights (singers, musicians): rights over the performance on the recording \u2014 to be credited, to protect the integrity of the performance, and to authorise / be paid when the recording is exploited.",
  "Quy\u1EC1n c\u1EE7a nh\xE0 s\u1EA3n xu\u1EA5t b\u1EA3n ghi \xE2m: quy\u1EC1n \u0111\u1ED1i v\u1EDBi ch\xEDnh b\u1EA3n thu \xE2m (file master) \u2014 ai b\u1ECF v\u1ED1n / s\u1EDF h\u1EEFu b\u1EA3n thu. Quy\u1EBFt \u0111\u1ECBnh vi\u1EC7c ph\xE1t h\xE0nh, ph\xE2n ph\u1ED1i, \u0111\u0103ng t\u1EA3i b\u1EA3n ghi l\xEAn c\xE1c n\u1EC1n t\u1EA3ng.": "Rights of the producer of the sound recording: rights over the recording itself (the master file) \u2014 whoever funded / owns the recording. Decides on releasing, distributing and uploading the recording to the platforms.",
  "Quy\u1EC1n ri\xEAng: {0}": "Separate rights: {0}",
  "QUY\u1EC0N S\u1EDE H\u1EEEU & T\xCDNH S\xC1NG T\u1EA0O": "OWNERSHIP & CREATIVITY",
  "Quy\u1EC1n T\xE1c gi\u1EA3": ["Publishing Rights", true],
  "Quy\u1EC1n t\xE1c gi\u1EA3 (nh\u1EA1c v\xE0 l\u1EDDi): quy\u1EC1n c\u1EE7a nh\u1EA1c s\u0129 / nh\xE0 xu\u1EA5t b\u1EA3n \xE2m nh\u1EA1c \u0111\u1ED1i v\u1EDBi ch\xEDnh t\xE1c ph\u1EA9m \xE2m nh\u1EA1c \u2014 cho ph\xE9p sao ch\xE9p, ph\xE1t h\xE0nh, bi\u1EC3u di\u1EC5n, \u0111\u01B0a l\xEAn m\u1EA1ng b\u1EA3n nh\u1EA1c / l\u1EDDi c\u1EE7a ca kh\xFAc.": "Copyright (music and lyrics): the rights of the composer / music publisher over the musical work itself \u2014 to authorise copying, releasing, performing and putting the score / lyrics online.",
  "S\u1EA3n ph\u1EA9m": "Product",
  "S\u1EA3n ph\u1EA9m n\xE0y \u0111\xE3 c\xF3 th\xF4ng tin ph\xE1t h\xE0nh \u0111\u01B0\u1EE3c g\u1EEDi.": "Release information has already been submitted for this product.",
  "S\u1EA3n ph\u1EA9m: {0} \u2014 {1}{2}": "Product: {0} \u2014 {1}{2}",
  "S\xE1ng t\xE1c / Composer": ["Composer", true],
  "S\xE1ng t\xE1c / Composer *": ["Composer *", true],
  "S\xE1ng t\xE1c, producer: {0}": "Composer, producer: {0}",
  "S\xE1ng t\xE1c:": "Composer:",
  "S\xE1ng t\xE1c: {0}": "Composer: {0}",
  "s\u1EDF h\u1EEFu {0}": "own {0}",
  "T\xE1c gi\u1EA3": "Author",
  "T\u1EA3i file PDF v\u1EEBa t\u1EA1o": "Download the PDF just created",
  "T\u1EA3i l\u1EA1i file PDF": "Download the PDF again",
  "T\xE0i li\u1EC7u ph\xE1t h\xE0nh": "Release documents",
  "T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng": "All platforms",
  "T\xEAn b\xE0i h\xE1t:": "Song title:",
  "T\xEAn ch\xEDnh th\u1EE9c c\u1EE7a ca kh\xFAc, \u0111\xFAng nh\u01B0 s\u1EBD hi\u1EC3n th\u1ECB khi ph\xE1t h\xE0nh.": "The official title of the song, exactly as it will appear on release.",
  "T\xEAn file": "File name",
  "T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin (b\u1EAFt bu\u1ED9c):": "Name of the person submitting the information (required):",
  "T\xEAn s\u1EA3n ph\u1EA9m": "Product title",
  "T\xEAn s\u1EA3n ph\u1EA9m / Product title": ["Product title", true],
  "T\xEAn s\u1EA3n ph\u1EA9m / Product title *": ["Product title *", true],
  "T\xEAn track {0}": "Track {0} title",
  "thay th\u1EBF": "replaced",
  "Th\u1EC3 lo\u1EA1i {0}": "Genre {0}",
  "Th\u1EC3 lo\u1EA1i / Genre": ["Genre", true],
  "Th\xEAm {0}": "Add {0}",
  "Th\xEAm link": "Add link",
  "Th\xEAm link ho\u1EB7c b\u1EA5m T\u1EA3i l\xEAn / Add a link or press Upload": ["Add a link or press Upload", true],
  "Th\xEAm link sound demo": "Add sound demo link",
  "Th\xEAm Preview Time": "Add Preview Time",
  "Thi\u1EBFt b\u1ECB: {0} \xB7 {1} \xB7 {2}": "Device: {0} \xB7 {1} \xB7 {2}",
  "Thi\u1EBFu": "Missing",
  "Thi\u1EBFu x\xE1c nh\u1EADn cho {0}. Ph\u1EA3i x\xE1c nh\u1EADn \u0111\u1EE7 3 quy\u1EC1n.": "Confirmation missing for {0}. All 3 rights must be confirmed.",
  "Thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "If any confirmation is missing, the song will not be released.",
  "Th\u1EDDi gian g\u1EEDi t\u1ED1i thi\u1EC3u:": "Minimum lead time:",
  "Th\u1EDDi gian ph\xE1t h\xE0nh": "Release timing",
  "Th\u1EDDi h\u1EA1n (c\xF3 hi\u1EC7u l\u1EF1c \u0111\u1EBFn ng\xE0y):": "Term (valid until):",
  "th\u1EDDi h\u1EA1n {0} \u2192 {1}": "term {0} \u2192 {1}",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:": "Term for uploading the recording:",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: ng\xE0y b\u1EAFt \u0111\u1EA7u ph\u1EA3i tr\u01B0\u1EDBc ng\xE0y k\u1EBFt th\xFAc.": "Upload term: the start date must be before the end date.",
  "Th\u1EDDi h\u1EA1n: ": "Term: ",
  "Th\u1EDDi h\u1EA1n: {0}": "Term: {0}",
  "Th\u1EDDi h\u1EA1n: ch\u1ECDn ng\xE0y cu\u1ED1i c\xF9ng m\xE0 quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p c\xF2n hi\u1EC7u l\u1EF1c. \u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng gi\u1EDBi h\u1EA1n / ch\u01B0a r\xF5.": "Term: choose the last date on which the licensed right is still valid. Leave empty if unlimited / unknown.",
  "TH\xD4NG TIN CHUNG": "GENERAL INFORMATION",
  "Th\xF4ng tin metadata": "Metadata",
  "Th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi": "Sender information",
  "TH\xD4NG TIN PH\xC1T H\xC0NH": "RELEASE INFORMATION",
  "Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 \u0111\u01B0\u1EE3c ghi nh\u1EADn.": "The release information has been recorded.",
  "Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 g\u1EEDi": "Release information sent",
  "Ti\u1EBFp t\u1EE5c \u2192": "Continue \u2192",
  "Ti\u1EBFp t\u1EE5c b\u01B0\u1EDBc 2 \u2192": "Continue to step 2 \u2192",
  "Ti\u1EBFp t\u1EE5c t\u1EEB {0}\u2026": "Continuing from {0}\u2026",
  "Ti\xEAu \u0111\u1EC1": "Title",
  "TikTok \u2265 24h \xB7 Zing MP3 \u2265 48h (Th\u1EE9 2\u2013Th\u1EE9 5) \xB7 Meta \u2265 04 ng\xE0y": "TikTok \u2265 24h \xB7 Zing MP3 \u2265 48h (Mon\u2013Thu) \xB7 Meta \u2265 4 days",
  "T\xF4i cam k\u1EBFt c\xE1c th\xF4ng tin khai b\xE1o l\xE0 ch\xEDnh x\xE1c; t\xF4i l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi to\xE0n b\u1ED9 n\u1ED9i dung \u0111\xE3 g\u1EEDi. T\xF4i ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt \u0111\u1ED1i v\u1EDBi m\u1ECDi khi\u1EBFu n\u1EA1i, tranh ch\u1EA5p ph\xE1t sinh li\xEAn quan \u0111\u1EBFn n\u1ED9i dung \u0111\xE3 khai b\xE1o, v\xE0 hi\u1EC3u r\u1EB1ng VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i, t\u1EA1m ng\u01B0ng ph\xE2n ph\u1ED1i ho\u1EB7c g\u1EE1 b\u1ECF n\u1ED9i dung n\u1EBFu ph\xE1t hi\u1EC7n th\xF4ng tin kh\xF4ng ch\xEDnh x\xE1c ho\u1EB7c c\xF3 tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.": "I confirm that the information declared is accurate; I am the owner or am lawfully authorised for all the content submitted. I bear full legal responsibility for any claims or disputes arising from the declared content, and I understand that VIEENT may refuse, suspend distribution of or remove the content if inaccurate information or a copyright dispute is found.",
  "T\xF4i cam k\u1EBFt c\xF3": "I confirm that I hold",
  "T\xF4i cam k\u1EBFt c\xF3 ": "I confirm that I hold ",
  "T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi": "I have read and agree to the",
  "T\xF4i \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn thi\u1EBFt b\u1ECB, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi gian khi t\xF4i g\u1EEDi khai b\xE1o n\xE0y \u2014 ch\u1EC9 nh\u1EB1m m\u1EE5c \u0111\xEDch x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.": "I agree that VIEENT records my device, platform and time when I submit this declaration \u2014 solely to identify the person making the declaration.",
  "T\xF4i hi\u1EC3u d\u1EF1 \xE1n g\u1EEDi ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n t\u1ED1i thi\u1EC3u \u2014 VIEENT c\xF3 th\u1EC3 kh\xF4ng k\u1ECBp h\u1ED7 tr\u1EE3 \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh. *": "I understand that this project was submitted without the minimum lead time \u2014 VIEENT may not be able to support the exact release date. *",
  "track \u2014 th\xEAm \u0111\u01B0\u1EE3c n\u1EBFu nhi\u1EC1u h\u01A1n; ghi \u0111\xFAng th\u1EE9 t\u1EF1 ph\xE1t h\xE0nh)": "tracks \u2014 add more if needed; list them in release order)",
  "Track {0} \u2013 S\xE1ng t\xE1c": "Track {0} \u2013 Composer",
  "Track n\xE0o kh\xE1c ph\u1EA7n chung?": "Which tracks differ from the general part?",
  "Tr\u1EA1ng th\xE1i": "Status",
  "Tr\xECnh b\xE0y:": "Performer:",
  "Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin:": "In case of disputes, copyright infringement or fraudulent information:",
  "Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin: Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan.": "In case of disputes, copyright infringement or fraudulent information: the Partner bears full legal responsibility and pays all related compensation costs.",
  "Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c": "At least 4 working days ahead",
  "Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y": "At least 14 days ahead",
  "T\u1EEB {0}": "From {0}",
  "T\u01B0 li\u1EC7u thi\u1EBFt k\u1EBF (Design specs)": "Design specs",
  "T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng (Promo assets)": "Promo assets",
  "T\u1EEB ng\xE0y": "From",
  "T\xF9y theo t\u1EEBng n\u1EC1n t\u1EA3ng": "Depends on the platform",
  "v\xE0": "and",
  "Vai tr\xF2 / ch\u1EE9c v\u1EE5": "Role / position",
  "vd 65 ho\u1EB7c 1:05": "e.g. 65 or 1:05",
  "vd: beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027": "e.g. beat bought from producer X, licensed only until 12/2027",
  "vd: \u0110\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129": "e.g. Artist representative",
  "V\xEC sao b\u1EA1n khai b\xE1o l\u1EA1i?": "Why are you declaring again?",
  "video k\xEAu g\u1ECDi fan tr\xEAn t\u1EA5t c\u1EA3 n\u1EC1n t\u1EA3ng": "video calling on fans across all platforms",
  "video ng\u1EAFn qu\u1EA3ng b\xE1 tr\u01B0\u1EDBc/sau ph\xE1t h\xE0nh": "short promo video before/after release",
  "VIEENT \u0111\xE3 x\xE1c nh\u1EADn th\xF4ng tin n\xE0y. N\u1EBFu b\u1EA1n s\u1EEDa v\xE0 g\u1EEDi l\u1EA1i, VIEENT s\u1EBD ki\u1EC3m tra l\u1EA1i.": "VIEENT has confirmed this information. If you edit and resubmit, VIEENT will review it again.",
  "VIEENT s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 n\u1EBFu c\u1EA7n b\u1ED5 sung.": "VIEENT will review it and contact you if anything more is needed.",
  "VIEENT s\u1EBD li\xEAn k\u1EBFt v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EA1o h\u1ED3 s\u01A1 (PDF / Word) trong th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m.": "VIEENT will link it to the product and create the dossier (PDF / Word) in the product's Drive folder.",
  "v\u0129nh vi\u1EC5n": "permanent",
  "V\u0129nh vi\u1EC5n": "Permanent",
  "V\u1EDBi lo\u1EA1i d\u1EF1 \xE1n n\xE0y, b\u1EA1n kh\xF4ng c\u1EA7n \u0111i\u1EC1n c\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung v\xE0 Thi\u1EBFt k\u1EBF.": "For this project type, you do not need to fill in Promo assets, Content direction and Design.",
  "Vui l\xF2ng ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n (Pitching / ch\u1EC9 ph\xE1t h\xE0nh / g\u1EA5p).": "Please choose a project type (Pitching / release only / urgent).",
  "Vui l\xF2ng ch\u1ECDn lo\u1EA1i h\xECnh: Single / EP / Album.": "Please choose a type: Single / EP / Album.",
  "Vui l\xF2ng ch\u1ECDn n\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p.": "Please choose the licensed platforms.",
  "Vui l\xF2ng ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh.": "Please choose a release date.",
  "Vui l\xF2ng ch\u1ECDn th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi.": "Please choose the term for uploading the recording.",
  "Vui l\xF2ng cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 v\xE0 ch\xEDnh x\xE1c \u0111\u1EC3 s\u1EA3n ph\u1EA9m hi\u1EC3n th\u1ECB chu\u1EA9n x\xE1c tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1. \xD4 c\xF3 d\u1EA5u * l\xE0 b\u1EAFt bu\u1ED9c.": "Please provide complete and accurate information so the product displays correctly on digital music platforms. Fields marked * are required.",
  'Vui l\xF2ng \u0111i\u1EC1n \xEDt nh\u1EA5t {0} m\u1EE5c \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung{1} (hi\u1EC7n c\xF3 {2}), ho\u1EB7c ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n "Ch\u1EC9 ph\xE1t h\xE0nh".': 'Please fill in at least {0} items in the Promo assets / Content direction{1} sections (currently {2}), or choose the project type "Release only".',
  "Vui l\xF2ng \u0111i\u1EC1n v\xE0 t\xEDch \u0111\u1EE7 c\xE1c m\u1EE5c.": "Please fill in and tick all required items.",
  "Vui l\xF2ng nh\u1EADp ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (vd: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129).": "Please enter your position / role (e.g. artist representative, artist's label).",
  "Vui l\xF2ng nh\u1EADp email h\u1EE3p l\u1EC7 c\u1EE7a b\u1EA1n \u2014 m\xE3 x\xE1c nh\u1EADn s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.": "Please enter your valid email \u2014 the confirmation code will be sent to it.",
  "Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng).": "Please enter the Label (or the artist name if there is no label).",
  "Vui l\xF2ng nh\u1EADp l\xFD do thay \u0111\u1ED5i (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).": "Please enter the reason for the change (at least 5 characters).",
  "Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y.": "Please enter the main artist.",
  "Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i h\xE1t.": "Please enter the song title.",
  "Vui l\xF2ng nh\u1EADp T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin.": "Please enter the name of the person submitting the information.",
  "Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi s\xE1ng t\xE1c.": "Please enter the composer's name.",
  "Vui l\xF2ng nh\u1EADp tracklist c\u1EE7a {0} (\xEDt nh\u1EA5t {1} track).": "Please enter the tracklist of the {0} (at least {1} tracks).",
  "Vui l\xF2ng th\xEAm link ho\u1EB7c t\u1EA3i l\xEAn File audio v\xE0 File h\xECnh (artwork) \u2014 hai m\u1EE5c n\xE0y b\u1EAFt bu\u1ED9c.": "Please add a link or upload the Audio file and the Artwork file \u2014 both are required.",
  'Vui l\xF2ng th\xEAm link profile ngh\u1EC7 s\u0129 tr\xEAn {0} (ho\u1EB7c t\xEDch "\u0110\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y").': 'Please add the artist profile link on {0} (or tick "Has released with VIEENT before").',
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn th\xF4ng tin x\xE1c minh.": "Please tick to agree that VIEENT records the verification information.",
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng v\xE0 Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's Terms of use and Copyright policy.",
  "Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn cam k\u1EBFt th\xF4ng tin khai b\xE1o ch\xEDnh x\xE1c v\xE0 quy\u1EC1n s\u1EDF h\u1EEFu / \u1EE7y quy\u1EC1n.": "Please tick to confirm that the declared information is accurate and that you own / are authorised for the rights.",
  "X\xE1c nh\u1EADn & xo\xE1 khai b\xE1o c\u0169": "Confirm & delete the previous declaration",
  "X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh": "Copyrights confirmation & release information",
  "X\xE1c nh\u1EADn m\xE3 & k\xFD b\u1EDFi {0} ({1})": "Confirm code & sign as {0} ({1})",
  "X\xE1c nh\u1EADn quy\u1EC1n": "Rights confirmation",
  "X\xE1c nh\u1EADn quy\u1EC1n \u2014 chung cho c\u1EA3 {0}": "Rights confirmation \u2014 for the whole {0}",
  "Xem / s\u1EEDa th\xF4ng tin \u0111\xE3 g\u1EEDi \u2192": "View / edit submitted information \u2192",
  "Xem & s\u1EEDa th\xF4ng tin": "View & edit information",
  "Xo\xE1 d\xF2ng": "Delete row",
  "Xo\xE1 link": "Delete link",
  "Xo\xE1 Preview Time": "Delete Preview Time",
  "Xo\xE1 track {0}": "Delete track {0}",
  "\xDD ngh\u0129a v\xE0 c\xE2u chuy\u1EC7n": "Meaning and story",
  "Zing MP3 / NCT / Spotify (khi BTV n\u1EC1n t\u1EA3ng y\xEAu c\u1EA7u)": "Zing MP3 / NCT / Spotify (when the platform editor requests it)",
  // Round 746 — AI Tagging
  "Cho bi\u1EBFt AI c\xF3 \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\xE1ng k\u1EC3 trong s\u1EA3n ph\u1EA9m n\xE0y hay kh\xF4ng. C\xE1c c\u1EDD n\xE0y \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi c\xE1c DSP g\u1EAFn nh\xE3n n\u1ED9i dung AI \u1EDF c\u1EA5p s\u1EA3n ph\u1EA9m.": "Indicate whether AI was used materially in this product. These flags are delivered to DSPs that tag AI content at the product level.",
  "Kh\xF4ng s\u1EED d\u1EE5ng AI \u0111\u1EC3 t\u1EA1o ra s\u1EA3n ph\u1EA9m n\xE0y": "No AI was used to create this product",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ED9t s\u1ED1 ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y": "AI was used to create some parts of this product",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 s\xE1ng t\xE1c b\xE0i h\xE1t (l\u1EDDi v\xE0 nh\u1EA1c)": "AI was used to write the song (lyrics and music)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o beat c\u1EE7a b\u1EA3n thu (audio)": "AI was used to create the recording beat (audio)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o vocal c\u1EE7a b\u1EA3n thu (audio)": "AI was used to create the recording vocal (audio)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ECDi ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y": "AI was used to create every part of this product",
  "Li\xEAn quan: Nh\u1EA1c s\u0129 (Composer) + T\xE1c gi\u1EA3 l\u1EDDi (Lyricist)": "Related: Composer + Lyricist",
  "Li\xEAn quan: Producer + Mixer": "Related: Producer + Mixer",
  "Li\xEAn quan: Ngh\u1EC7 s\u0129 ch\xEDnh + Featuring": "Related: Main artist + Featuring artist",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n (100%) b\u1EB1ng AI.": "VIEENT does not accept products made 100% with AI.",
  "B\u1EA1n c\xF3 mu\u1ED1n t\u1EA1o s\u1EA3n ph\u1EA9m c\xF3 vocal ng\u01B0\u1EDDi th\u1EADt, ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng kh\xF4ng?": "Would you like to create a product with a real human vocal, or remake the beat by hand?",
  "C\xF3, t\xF4i s\u1EBD nh\u1EADp l\u1EA1i th\xF4ng tin": "Yes, I will re-enter the information",
  "Kh\xF4ng": "No",
  "Kh\xF4ng d\xF9ng AI": "No AI used",
  "AI t\u1EA1o to\xE0n b\u1ED9": "AI created every part",
  "Vi\u1EBFt b\xE0i h\xE1t (l\u1EDDi + nh\u1EA1c)": "Song writing (lyrics + music)",
  "Beat (audio)": "Beat (audio)",
  "Vocal (audio)": "Vocal (audio)",
  "Vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging: s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI hay kh\xF4ng.": "Please answer AI Tagging: was AI used in this product or not.",
  "Vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI.": "Please tick at least one part of the product that used AI.",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI. Vui l\xF2ng s\u1EED d\u1EE5ng vocal th\u1EADt ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng.": "VIEENT does not accept products made entirely with AI. Please use a real human vocal or remake the beat by hand.",
  // Round 747 — policy 04
  "04 . QUY \u0110\u1ECANH COVER, SOUNDALIKE & HIDDEN RECORDING": "04 . COVER, SOUNDALIKE & HIDDEN RECORDING POLICY",
  "COVER & SOUNDALIKE": "COVER & SOUNDALIKE",
  "Soundalike \u2013 VIEENT kh\xF4ng nh\u1EADn:": "Soundalike \u2013 VIEENT does not accept:",
  "b\u1EA3n b\u1EAFt ch\u01B0\u1EDBc b\u1EA3n g\u1ED1c t\u1EDBi m\u1EE9c kh\xF3 ph\xE2n bi\u1EC7t (gi\u1ECDng, \xE2m s\u1EAFc, ph\u1ED1i, s\u1EA3n xu\u1EA5t), k\u1EC3 c\u1EA3 speed up, slowed, \u0111\u1ED5i tempo. Ch\u1EC9 nh\u1EADn khi do ngh\u1EC7 s\u0129 g\u1ED1c l\xE0m ho\u1EB7c c\xF3 v\u0103n b\u1EA3n cho ph\xE9p c\u1EE7a ch\u1EE7 s\u1EDF h\u1EEFu b\u1EA3n ghi g\u1ED1c.": "recordings that imitate the original so closely they are hard to tell apart (voice, timbre, arrangement, production), including sped-up, slowed or tempo-changed versions. Accepted only when made by the original artist or with written permission from the owner of the original recording.",
  "Cover \u2013 ch\u1EC9 nh\u1EADn khi c\xF3 c\xE1ch th\u1EC3 hi\u1EC7n ri\xEAng v\xE0 \u0111\u1EE7 5 \u0111i\u1EC1u ki\u1EC7n:": "Cover \u2013 accepted only with its own interpretation and all 5 conditions:",
  "1. Ghi \u0111\xFAng t\xE1c gi\u1EA3 g\u1ED1c trong metadata.": "1. The original author is correctly credited in the metadata.",
  "2. D\xF9ng ngh\u1EC7 danh ri\xEAng, kh\xF4ng d\xF9ng t\xEAn ngh\u1EC7 s\u0129 g\u1ED1c hay t\xEAn d\u1EC5 g\xE2y nh\u1EA7m l\u1EABn.": "2. Uses its own artist name, not the original artist's name or a confusing one.",
  "3. ISRC m\u1EDBi, kh\xF4ng d\xF9ng l\u1EA1i ISRC c\u1EE7a b\u1EA3n g\u1ED1c hay b\u1EA3n kh\xE1c.": "3. A new ISRC, not reusing the ISRC of the original or any other recording.",
  "4. T\xEAn b\xE0i/ version kh\xF4ng nh\u1EAFc ngh\u1EC7 s\u0129 g\u1ED1c (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026).": "4. The title/version does not mention the original artist (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026).",
  "5. Kh\xF4ng gi\u1EA3 gi\u1ECDng ngh\u1EC7 s\u0129 kh\xE1c, k\u1EC3 c\u1EA3 gi\u1ECDng AI.": "5. Does not imitate another artist's voice, including AI voices.",
  "HIDDEN RECORDING (TIKTOK)": "HIDDEN RECORDING (TIKTOK)",
  "Hidden Recording \u2013 VIEENT kh\xF4ng nh\u1EADn:": "Hidden Recording \u2013 VIEENT does not accept:",
  "b\u1EA3n thu ch\u1EE9a b\xE0i h\xE1t kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p nh\u01B0ng c\u1ED1 t\xECnh che gi\u1EA5u (bi\u1EBFn \u0111\u1ED5i \xE2m thanh) ho\u1EB7c khai metadata sai l\u1EC7ch \u0111\u1EC3 l\u1ECDt b\u1ED9 l\u1ECDc ki\u1EC3m duy\u1EC7t, chi\u1EBFm doanh thu t\u1EEB video UGC.": "recordings that contain an unauthorized song but deliberately hide it (altering the audio) or declare false metadata to slip past moderation filters and take revenue from UGC videos.",
  "H\u1EADu qu\u1EA3:": "Consequences:",
  "b\u1ECB g\u1EE1 kh\u1ECFi th\u01B0 vi\u1EC7n nh\u1EA1c TikTok, lo\u1EA1i kh\u1ECFi h\u1EC7 th\u1ED1ng qu\xE9t UGC, kh\xF4ng \u0111\u01B0\u1EE3c t\xEDnh doanh thu; ph\xED": "removed from the TikTok music library, excluded from UGC scanning, earns no revenue; a fee of",
  "10 USD/b\u1EA3n": "10 USD/recording",
  "tr\u1EEB v\xE0o doanh thu th\xE1ng. G\u1EEDi l\u1EA1i v\u1EDBi m\xE3 \u0111\u1ECBnh danh m\u1EDBi m\xE0 v\u1EABn vi ph\u1EA1m s\u1EBD b\u1ECB ph\u1EA1t ti\u1EBFp.": "is deducted from monthly revenue. Re-submitting with a new identifier that still violates will be penalized again.",
  "Label vi ph\u1EA1m t\u1EEB 2 l\u1EA7n tr\u1EDF l\xEAn, VIEENT s\u1EBD ng\u01B0ng nh\u1EADn ph\xE1t h\xE0nh t\u1EEB label \u0111\xF3.": "A label that violates 2 or more times will no longer be accepted for release by VIEENT.",
  "\xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh qua VIEENT \xB7 Cover & Soundalike theo Spotify Covers and Soundalike Policy \xB7 Hidden Recording theo TikTok Problematic Delivery Penalty Program": "Applies to all products released via VIEENT \xB7 Cover & Soundalike per Spotify Covers and Soundalike Policy \xB7 Hidden Recording per TikTok Problematic Delivery Penalty Program",
  // Round 750 — one tick for terms + copyright + AI policy
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's Terms of use, Copyright policy and AI-assisted music release policy.",
  // Round 753 — public Phái sinh form
  "B\u1EA3n ph\xE1i sinh": "Derivative version",
  "Xo\xE1": "Delete",
  "T\xEAn b\xE0i *": "Title *",
  "Phi\xEAn b\u1EA3n *": "Version *",
  "\u2014 Ch\u1ECDn \u2014": "\u2014 Select \u2014",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *": "Performing artist *",
  "Th\u1EC3 lo\u1EA1i": "Genre",
  "Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn": "Planned release date",
  "Link file audio *": "Audio file link *",
  "(link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)": "(Drive / Dropbox\u2026 link with view access)",
  "Link artwork": "Artwork link",
  "(d\xE1n link ho\u1EB7c to\xE0n b\u1ED9 l\u1EDDi)": "(paste a link or the full lyrics)",
  "Ghi ch\xFA": "Note",
  "M\xE3 tham chi\u1EBFu c\u1EE7a b\u1EA1n:": "Your reference code:",
  "M\u1ED9t email x\xE1c nh\u1EADn \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi \u0111\u1EBFn h\xF2m th\u01B0 b\u1EA1n \u0111\xE3 nh\u1EADp (ki\u1EC3m tra c\u1EA3 m\u1EE5c Spam).": "A confirmation email has been sent to the address you entered (check your Spam folder too).",
  "H\xE3y l\u01B0u l\u1EA1i m\xE3 tham chi\u1EBFu n\xE0y \u0111\u1EC3 h\u1ECFi v\u1EC1 form sau n\xE0y.": "Please keep this reference code to ask about the form later.",
  "File audio *": "Audio file *",
  "t\u1EA3i file l\xEAn, ho\u1EB7c d\xE1n link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem": "upload the file, or paste a Drive / Dropbox\u2026 link with view access",
  "t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link": "upload the image, or paste a link",
  "Th\xF4ng tin b\xE0i g\u1ED1c \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n t\u1EEB link c\u1EE7a VIEENT.": "The original song details are filled in from your VIEENT link.",
  "B\u1EA1n v\u1EABn c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.": "You can still fill it in by hand below.",
  "Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c).": "Please choose your role (Label owner, Label team, or write another role).",
  "Vai tr\xF2 c\u1EE7a b\u1EA1n *": "Your role *",
  "Ch\u1EE7 s\u1EDF h\u1EEFu label": "Label owner (owns the label)",
  "\u0110\u1ED9i ng\u0169 \u0111\u1EA1i di\u1EC7n label": "Label team (represents the label)",
  "Kh\xE1c": "Other",
  "Ghi r\xF5 vai tr\xF2 c\u1EE7a b\u1EA1n": "Write your role",
  "\u2713 Label n\xE0y c\xF3 trong h\u1EC7 th\u1ED1ng VIEENT \u2014 b\u1EA1n c\xF3 th\u1EC3 ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB danh s\xE1ch b\xEAn d\u01B0\u1EDBi.": "\u2713 This label is in the VIEENT system \u2014 you can pick the original song from the list below.",
  "Label n\xE0y c\xF3 trong h\u1EC7 th\u1ED1ng VIEENT \u2014 b\u1EA1n c\xF3 th\u1EC3 ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB danh s\xE1ch b\xEAn d\u01B0\u1EDBi.": "This label is in the VIEENT system \u2014 you can pick the original song from the list below.",
  "Ch\u01B0a th\u1EA5y label n\xE0y trong h\u1EC7 th\u1ED1ng \u2014 b\u1EA1n v\u1EABn \u0111i\u1EC1n th\xF4ng tin b\xE0i g\u1ED1c b\u1EB1ng tay \u0111\u01B0\u1EE3c.": "We could not find this label in our system \u2014 you can still fill in the original song by hand.",
  "Ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB c\xE1c b\xE0i \u0111\xE3 ph\xE1t h\xE0nh c\u1EE7a label": "Pick the original song from the label's released songs",
  "T\xECm theo t\xEAn b\xE0i, ngh\u1EC7 s\u0129 ho\u1EB7c m\xE3 DID\u2026": "Search by song, artist or DID\u2026",
  "\u0110ang t\xECm\u2026": "Searching\u2026",
  "Kh\xF4ng th\u1EA5y b\xE0i n\xE0o. B\u1EA1n c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.": "No song found. You can fill it in by hand below.",
  "Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n b\xE0i g\u1ED1c": "Original song credits",
  "(kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 d\xF9ng \u0111\u1EC3 sao ch\xE9p xu\u1ED1ng c\xE1c b\u1EA3n ph\xE1i sinh)": "(optional \u2014 used to copy down to the derivative versions)",
  "\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c": "\u2935 Copy credits from the original",
  "\u2935 \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n": "\u2935 Apply to all versions",
  "H\xE3y \u0111i\u1EC1n Composer / Lyricist / Producer / Mixer c\u1EE7a b\xE0i g\u1ED1c \u1EDF m\u1EE5c 2 tr\u01B0\u1EDBc.": "Fill in the original's Composer / Lyricist / Producer / Mixer in section 2 first.",
  "T\xEAn b\u1EA3n ph\xE1i sinh \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n theo t\xEAn b\xE0i g\u1ED1c \u2014 h\xE3y th\xEAm phi\xEAn b\u1EA3n n\u1EBFu c\u1EA7n.": "The version name is pre-filled from the original title \u2014 add the version name if you like.",
  "B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF m\u1EE5c 2": "This version belongs to a DIFFERENT original song than the one in section 2",
  "B\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y": "This version's original song",
  "B\xE0i g\u1ED1c": "Original",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter this version's original song title.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter the artist of this version's original song.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter the DID or a link of this version's original song.",
  "(b\xE0i g\u1ED1c)": "(original)",
  "Kh\xF4ng nh\u1EADn ra d\xF2ng ti\xEAu \u0111\u1EC1. H\xE3y d\xF9ng file Excel m\u1EABu (n\xFAt t\u1EA3i m\u1EABu) v\xE0 gi\u1EEF nguy\xEAn t\xEAn c\xE1c c\u1ED9t.": "The header row was not recognised. Please use the Excel template (download button) and keep the column names.",
  "File kh\xF4ng c\xF3 d\xF2ng d\u1EEF li\u1EC7u n\xE0o.": "The file has no data rows.",
  "D\xF2ng": "Row",
  "ng\xE0y ph\xE1t h\xE0nh kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c, b\u1ECF qua.": "release date could not be read, skipped.",
  "link kh\xF4ng h\u1EE3p l\u1EC7": "invalid link",
  "kh\xF4ng hi\u1EC3u m\u1EE5c AI Tagging \u2014 h\xE3y ch\u1ECDn l\u1EA1i tr\xEAn form.": "AI Tagging value not understood \u2014 please choose it again on the form.",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI.": "VIEENT does not accept 100% AI products.",
  "Ch\u1EC9 \u0111\u1ECDc": "Only the first",
  "d\xF2ng \u0111\u1EA7u ti\xEAn.": "rows were read.",
  "File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 3 MB).": "File too large (max 3 MB).",
  "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file Excel n\xE0y.": "This Excel file could not be read.",
  "Nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc?": "Many versions at once?",
  "\u2B07 T\u1EA3i file Excel m\u1EABu": "\u2B07 Download the Excel template",
  "\u2B06 Nh\u1EADp t\u1EEB Excel": "\u2B06 Import from Excel",
  "\u0110ang \u0111\u1ECDc\u2026": "Reading\u2026",
  "M\u1ED7i d\xF2ng Excel l\xE0 m\u1ED9t b\u1EA3n ph\xE1i sinh v\xE0 c\xF3 th\u1EC3 thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c kh\xE1c nhau. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi, r\u1ED3i t\u1EA3i file audio l\xEAn.": "Each Excel row is one derivative version and can belong to a different original song. After importing you can still review and edit every version below, then upload the audio files.",
  "b\u1EA3n ph\xE1i sinh": "derivative versions",
  "b\u1EA3n thu\u1ED9c b\xE0i g\u1ED1c kh\xE1c": "versions of other originals",
  "b\xE0i g\u1ED1c kh\xE1c nhau": "different originals",
  "Th\xEAm v\xE0o form": "Add to the form",
  "Hu\u1EF7": "Cancel",
  "Feature Artist": "Featured artist",
  "Feat. ngh\u1EC7 s\u0129\u2026": "Feat. artist\u2026",
  "T\xE1c quy\u1EC1n": "Rights",
  "T\xE1c quy\u1EC1n ri\xEAng cho b\u1EA3n n\xE0y": "Separate rights for this version",
  "gi\u1ED1ng m\u1EE5c 4": "same as section 4",
  "Ch\u1EC9 \u0111i\u1EC1n n\u1EBFu quy\u1EC1n c\u1EE7a b\u1EA3n n\xE0y kh\xE1c ph\u1EA7n chung \u1EDF m\u1EE5c 4. \u0110\xE3 \u0111i\u1EC1n th\xEC ph\u1EA3i \u0111\u1EE7 3 quy\u1EC1n, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi h\u1EA1n.": "Fill in only if this version's rights differ from the shared block in section 4. If you do, all 3 rights, the platforms and the term are required.",
  "Ghi ch\xFA th\xEAm cho b\u1EA3n n\xE0y:": "Extra note for this version:",
  'Khai b\xE1o quy\u1EC1n \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF tr\xEAn, gi\u1ED1ng m\u1EE5c khai b\xE1o b\u1EA3n quy\u1EC1n c\u1EE7a form ph\xE1t h\xE0nh. \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n; n\u1EBFu m\u1ED9t b\u1EA3n c\xF3 quy\u1EC1n kh\xE1c, m\u1EDF "T\xE1c quy\u1EC1n ri\xEAng cho b\u1EA3n n\xE0y" trong b\u1EA3n \u0111\xF3.': 'Declare the rights for the derivative versions above, as in the rights declaration of the release form. It applies to all versions; if one version has different rights, open "Separate rights for this version" inside that version.',
  "B\u1EA3n ph\xE1i sinh {0}: {1}": "Version {0}: {1}",
  "\u0110\xE3 g\u1EEDi th\xE0nh c\xF4ng": "Sent successfully",
  "VIEENT \u0111\xE3 nh\u1EADn th\xF4ng tin c\xE1c b\u1EA3n ph\xE1i sinh c\u1EE7a b\u1EA1n v\xE0 s\u1EBD ki\u1EC3m tra, li\xEAn h\u1EC7 l\u1EA1i qua email n\u1EBFu c\u1EA7n b\u1ED5 sung.": "VIEENT has received your derivative versions and will review them and contact you by email if anything is missing.",
  "G\u1EEDi b\u1EA3n ph\xE1i sinh": "Submit derivative versions",
  "D\xE0nh cho c\xE1c phi\xEAn b\u1EA3n ph\xE1i sinh (Lofi, Remix, Speed up\u2026) c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.": "For derivative versions (Lofi, Remix, Speed up\u2026) of an already released song. Please fill in every field marked *.",
  "T\xEAn ng\u01B0\u1EDDi g\u1EEDi *": "Sender name *",
  "Email li\xEAn h\u1EC7 *": "Contact email *",
  "B\xE0i h\xE1t g\u1ED1c": "Original song",
  "B\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt ph\u1EA3i \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh.": "The original with a real human vocal must be released first, then the derivative versions.",
  "T\xEAn b\xE0i g\u1ED1c *": "Original title *",
  "Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *": "Original artist *",
  "M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c": "DID of the original",
  "Link b\xE0i g\u1ED1c": "Original link",
  "(Spotify / YouTube\u2026)": "(Spotify / YouTube\u2026)",
  "C\u1EA7n \xEDt nh\u1EA5t m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c.": "At least the DID or a link of the original is required.",
  "C\xE1c b\u1EA3n ph\xE1i sinh": "Derivative versions",
  "+ Th\xEAm b\u1EA3n ph\xE1i sinh": "+ Add a derivative version",
  "Ghi ch\xFA chung": "General note",
  "T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "I confirm the original (real human vocal) of the songs above has been released.",
  "T\xF4i cam k\u1EBFt l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh n\xE0y, v\xE0 ch\u1ECBu tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt v\u1EC1 th\xF4ng tin \u0111\xE3 khai.": "I declare that I am the owner or lawfully authorized for these derivative versions, and I am legally responsible for the information given.",
  "\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI": "Terms of use, Copyright policy and AI-assisted music release policy",
  "Vui l\xF2ng ki\u1EC3m tra l\u1EA1i:": "Please check:",
  "G\u1EEDi cho VIEENT": "Send to VIEENT",
  "Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi.": "Please enter the sender name.",
  "Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7.": "Please enter a valid contact email.",
  "Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c.": "Please enter the original title.",
  "Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c.": "Please enter the original artist.",
  "Vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link (Spotify / YouTube\u2026) c\u1EE7a b\xE0i g\u1ED1c.": "Please enter the DID or a link (Spotify / YouTube\u2026) of the original.",
  "Vui l\xF2ng th\xEAm \xEDt nh\u1EA5t m\u1ED9t b\u1EA3n ph\xE1i sinh.": "Please add at least one derivative version.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i.": "Derivative version {0}: please enter the title.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn phi\xEAn b\u1EA3n (Lofi, Remix\u2026).": "Derivative version {0}: please choose the version (Lofi, Remix\u2026).",
  "B\u1EA3n ph\xE1i sinh {0}: EP/Album c\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i (ho\u1EB7c x\xF3a danh s\xE1ch b\xE0i \u0111\u1EC3 g\u1EEDi nh\u01B0 Single).": "Derivative version {0}: an EP/Album needs at least 2 songs (or remove the song list to send it as a Single).",
  "B\u1EA3n ph\xE1i sinh {0}: b\xE0i s\u1ED1 {1} ch\u01B0a c\xF3 t\xEAn.": "Derivative version {0}: song {1} has no title.",
  'B\u1EA3n ph\xE1i sinh {0}: t\xEAn b\xE0i "{1}" b\u1ECB tr\xF9ng trong danh s\xE1ch b\xE0i.': 'Derivative version {0}: the song "{1}" appears twice in the song list.',
  "B\u1EA3n ph\xE1i sinh {0}: link audio c\u1EE7a b\xE0i {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Derivative version {0}: the audio link of song {1} must start with http:// or https://.",
  "EP / Album \u2014 {0} b\xE0i": "EP / Album \u2014 {0} songs",
  "Single \u2014 1 b\xE0i": "Single \u2014 1 song",
  "M\u1ED7i b\xE0i c\xF3 t\xEAn ri\xEAng; file audio, credits c\u1EE7a t\u1EEBng b\xE0i l\xE0 t\xF9y ch\u1ECDn (t\xEAn s\u1EA3n ph\u1EA9m, t\xE1c quy\u1EC1n, artwork\u2026 d\xF9ng chung cho c\u1EA3 s\u1EA3n ph\u1EA9m).": "Each song has its own title; the audio file and credits of each song are optional (product name, rights, artwork\u2026 are shared by the whole product).",
  "S\u1EA3n ph\u1EA9m n\xE0y c\xF3 nhi\u1EC1u h\u01A1n m\u1ED9t b\xE0i (EP / Album)? B\u1EA5m th\xEAm b\xE0i.": "Does this product have more than one song (EP / Album)? Click Add song.",
  "X\xF3a b\xE0i n\xE0y": "Remove this song",
  "File audio c\u1EE7a b\xE0i n\xE0y": "Audio file of this song",
  "Link audio c\u1EE7a b\xE0i n\xE0y": "Audio link of this song",
  "(t\xF9y ch\u1ECDn)": "(optional)",
  "Credits c\u1EE7a b\xE0i (t\xF9y ch\u1ECDn)": "Song credits (optional)",
  "Th\xEAm b\xE0i": "Add song",
  "Sheet Songs: kh\xF4ng nh\u1EADn ra d\xF2ng ti\xEAu \u0111\u1EC1, b\u1ECF qua.": "Songs sheet: header row not recognised, skipped.",
  "EP/Album c\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u2014 ch\u1EC9 c\xF3 1 d\xF2ng trong sheet Songs, n\xEAn gi\u1EEF l\xE0 Single.": "An EP/Album needs at least 2 songs \u2014 only 1 row in the Songs sheet, so it stays a Single.",
  "Sheet Songs: kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m": "Songs sheet: product not found",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y.": "Derivative version {0}: please enter the performing artist.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp link file audio (Drive\u2026).": "Derivative version {0}: please enter the audio file link (Drive\u2026).",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging.": "Derivative version {0}: please answer AI Tagging.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\xF3 d\xF9ng AI.": "Derivative version {0}: please tick at least one part that used AI.",
  "B\u1EA3n ph\xE1i sinh {0}: VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.": "Derivative version {0}: VIEENT does not accept products made entirely with AI.",
  "Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "Please confirm the original (real human vocal) has been released.",
  "Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA1n s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh.": "Please confirm you own or are lawfully authorized for the derivative versions.",
  "(\u0111i\u1EC1n m\u1ED9t l\u1EA7n, m\u1ED7i b\u1EA3n v\u1EABn s\u1EEDa ri\xEAng \u0111\u01B0\u1EE3c)": "(fill once; each version can still be edited)",
  "\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng": "screenshot of a message / email / contract",
  "M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung.": "Each click adds a version below, pre-filled with the song name and the shared details.",
  "Th\u1EDDi h\u1EA1n": "Term",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y": "Performing artist",
  "T\xE1c quy\u1EC1n c\u1EE7a b\u1EA3n n\xE0y *": "Rights for this version *",
  "\u29C9 Gi\u1ED1ng b\u1EA3n tr\u01B0\u1EDBc": "\u29C9 Same as previous version",
  "\u29C9 Nh\xE2n b\u1EA3n": "\u29C9 Duplicate",
  "Artwork": "Artwork",
  "\u29C9 D\xF9ng c\xE2u tr\u1EA3 l\u1EDDi AI c\u1EE7a b\u1EA3n 1 cho t\u1EA5t c\u1EA3": "\u29C9 Use version 1's AI answers for all",
  "N\u1EC1n t\u1EA3ng": "Platforms",
  "\u29C9 \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n": "\u29C9 Apply to all versions",
  "B\u1EA5m \u0111\u1EC3 th\xEAm c\xE1c phi\xEAn b\u1EA3n b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh:": "Click to add the versions you want to release:",
  "S\u1EDF h\u1EEFu": "Owned",
  "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p c\u1EA3 3 quy\u1EC1n": "Licensed, all 3 rights",
  "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p": "Licensed",
  "T\u1EA1o th\xEAm m\u1ED9t b\u1EA3n gi\u1ED1ng b\u1EA3n n\xE0y (kh\xF4ng ch\xE9p file)": "Create another version like this one (files are not copied)",
  "S\u1EDF h\u1EEFu c\u1EA3 3 quy\u1EC1n": "Owns all 3 rights",
  "Tu\u1EF3 ch\u1EC9nh t\u1EEBng quy\u1EC1n": "Custom, per right",
  "Th\xF4ng tin chung cho m\u1ECDi b\u1EA3n": "Shared details for all versions",
  "B\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh: c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.": "Original already released: a Spotify link, or UPC / ISRC codes, are required.",
  "B\u1EA1n g\u1EEDi g\xEC? *": "What are you sending? *",
  "B\u1EA3n ph\xE1i sinh {0}: b\xE0i g\u1ED1c c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.": "Derivative version {0}: the original needs a Spotify link, or UPC / ISRC codes.",
  "B\u1EA3n ph\xE1i sinh {0}: m\xE3 ISRC ph\u1EA3i g\u1ED3m 12 k\xFD t\u1EF1.": "Derivative version {0}: the ISRC must be 12 characters.",
  "B\u1EA3n ph\xE1i sinh {0}: m\xE3 UPC ph\u1EA3i c\xF3 12\u201314 ch\u1EEF s\u1ED1.": "Derivative version {0}: the UPC must have 12\u201314 digits.",
  "Chuy\u1EC3n net \u2014 danh s\xE1ch b\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh": "Transfer \u2014 a list of originals already released",
  "Danh s\xE1ch b\xE0i g\u1ED1c & b\u1EA3n ph\xE1i sinh": "Originals & derivative versions",
  "Kho nh\u1EA1c \u2014 danh s\xE1ch b\xE0i g\u1ED1c ch\u01B0a ph\xE1t h\xE0nh": "Music stock \u2014 a list of originals not released yet",
  "Kh\xF4ng c\xF3 d\xF2ng n\xE0o c\xF3 tick phi\xEAn b\u1EA3n.": "No row has a version ticked.",
  "Label & th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi": "Label & sender details",
  "M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (ch\u01B0a ph\xE1t h\xE0nh, kh\xF4ng c\u1EA7n link). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.": "Each derivative states its own original (not released yet, no link needed). Fastest: download the Excel template, one row per original, tick (x) the versions.",
  "M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (\u0111\xE3 ph\xE1t h\xE0nh: link Spotify ho\u1EB7c UPC / ISRC). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.": "Each derivative states its own original (released: Spotify link or UPC / ISRC). Fastest: download the Excel template, one row per original, tick (x) the versions.",
  "M\u1ED7i d\xF2ng Excel l\xE0 M\u1ED8T B\xC0I G\u1ED0C; tick (x) c\xE1c phi\xEAn b\u1EA3n mu\u1ED1n ph\xE1t h\xE0nh, m\u1ED7i d\u1EA5u x t\u1EA1o m\u1ED9t b\u1EA3n ph\xE1i sinh. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi.": "Each Excel row is ONE ORIGINAL; tick (x) the versions you want, each x creates one derivative version. You can still review and edit every version below.",
  "M\u1ED9t b\xE0i g\u1ED1c + c\xE1c b\u1EA3n ph\xE1i sinh": "One original + its derivative versions",
  "S\u1EEDa": "Edit",
  "T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn s\u1EBD \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc c\xE1c b\u1EA3n ph\xE1i sinh.": "I confirm the originals (real human vocals) of the songs above will be released before the derivative versions.",
  "b\xE0i g\u1ED1c": "originals",
  "b\u1EA3n \u0111\u1EA7u ti\xEAn.": "versions.",
  "ch\u01B0a tick phi\xEAn b\u1EA3n n\xE0o, b\u1ECF qua.": "no version ticked, skipped.",
  "\u2B07 M\u1EABu nhi\u1EC1u b\xE0i g\u1ED1c": "\u2B07 Template for many originals",
  "Form n\xE0y s\u1EBD \u0111\u01B0\u1EE3c th\xEAm v\xE0o l\xF4": "This form will be added to batch",
  "B\u1ECF": "Remove",
  "\u0110\xE3 g\u1EEDi form tr\u01B0\u1EDBc \u0111\xF3?": "Sent a form before?",
  "\u{1F4C2} Xem c\xE1c form \u0111\xE3 g\u1EEDi": "\u{1F4C2} See the forms I sent",
  "(d\xF9ng \u0111\xFAng Label v\xE0 email \u0111\xE3 d\xF9ng tr\u01B0\u1EDBc \u0111\xF3)": "(use the same Label and e-mail as before)",
  "Kh\xF4ng t\xECm th\u1EA5y form n\xE0o v\u1EDBi Label v\xE0 email n\xE0y.": "No form found for this Label and e-mail.",
  "b\u1EA3n": "versions",
  "\u1EA8n": "Hide",
  "Xem t\u1EEBng b\u1EA3n": "See each version",
  "\u2795 G\u1EEDi th\xEAm v\xE0o l\xF4 n\xE0y": "\u2795 Add to this batch",
  "Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t": "Or upload a lyrics file",
  "Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt": "Word / PDF / text \u2014 .docx, .pdf, .txt",
  "\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?": "The lyrics box already has text. Replace it with the link to the uploaded file?",
  "Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh": "Post-release promotion",
  "G\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y": "Submit at least 04 days before the release date",
  "C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh).": "{0} days left \u2014 deadline met (at least 04 days before release).",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Only {0} days left \u2014 post-release promotion projects must be submitted at least 04 days before the release date.",
  "\u0110\u1ED9c quy\u1EC1n 2 n\u0103m": "Exclusive, 2 years",
  "\u0110\u1ED9c quy\u1EC1n 3 n\u0103m": "Exclusive, 3 years",
  "\u0110\u1ED9c quy\u1EC1n 5 n\u0103m": "Exclusive, 5 years",
  "\u0110\u1ED9c quy\u1EC1n V\u0129nh vi\u1EC5n": "Exclusive, perpetual",
  "VIEENT \u0111\u1EC1 xu\u1EA5t": "Let VIEENT propose",
  "\u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Promotion support package proposal",
  'Ch\u1ECDn m\u1ED9t l\u1EF1a ch\u1ECDn. N\u1EBFu b\u1EA1n kh\xF4ng ch\u1ECDn, h\u1EC7 th\u1ED1ng m\u1EB7c \u0111\u1ECBnh l\xE0 "VIEENT \u0111\u1EC1 xu\u1EA5t".': `Choose one option. If you don't choose, it defaults to "Let VIEENT propose".`,
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. N\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi sau v\xE0 c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT.": "Optional. If you don't have them yet, you can send now and update VIEENT later.",
  "C\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 n\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi v\xE0 b\u1ED5 sung sau cho VIEENT. B\u1EA1n c\u1EA7n ch\u1ECDn \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng \u1EDF cu\u1ED1i.": "The Promo assets / Content direction sections are optional \u2014 if you don't have them yet, send now and add them later. Please choose a Promotion support package at the end.",
  "B\u1EA1n ch\u01B0a \u0111i\u1EC1n m\u1EE5c n\xE0o \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung. N\u1EBFu g\u1EEDi b\xE2y gi\u1EDD, b\u1EA1n s\u1EBD c\u1EA7n g\u1EEDi c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT sau. V\u1EABn g\u1EEDi?": "You haven't filled anything in the Promo assets / Content direction section. If you send now, you will need to send VIEENT an update later. Send anyway?",
  "\u0110\u1EC0 XU\u1EA4T G\xD3I H\u1ED6 TR\u1EE2 TRUY\u1EC0N TH\xD4NG": "PROMOTION SUPPORT PACKAGE PROPOSAL",
  "G\xF3i \u0111\u1EC1 xu\u1EA5t": "Proposed package",
  'Vui l\xF2ng ch\u1ECDn m\u1ED9t \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng (ho\u1EB7c "VIEENT \u0111\u1EC1 xu\u1EA5t").': 'Please choose a Promotion support package proposal (or "Let VIEENT propose").',
  '\u2139\uFE0F Nh\u1EDB m\u1EDF quy\u1EC1n "Anyone with the link" \u0111\u1EC3 VIEENT sao ch\xE9p \u0111\u01B0\u1EE3c. N\u1EBFu ch\u01B0a m\u1EDF, VIEENT s\u1EBD li\xEAn h\u1EC7 l\u1EA1i \u2014 b\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.': `\u2139\uFE0F Please set sharing to "Anyone with the link" so VIEENT can copy the file. If it isn't, VIEENT will contact you \u2014 you can still submit.`,
  "\u2139\uFE0F Link ngo\xE0i Google Drive: VIEENT c\xF3 th\u1EC3 ph\u1EA3i t\u1EA3i tay. N\u1EBFu \u0111\u01B0\u1EE3c, h\xE3y d\xF9ng n\xFAt T\u1EA3i l\xEAn ho\u1EB7c link Google Drive (Anyone with the link). B\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.": "\u2139\uFE0F Links outside Google Drive may have to be downloaded by hand. If you can, use the Upload button or a Google Drive link (Anyone with the link). You can still submit."
};

// lib/i18n.js
var LANGS = ["vi", "bi", "en"];
var cur = "vi";
var pdfShort = false;
var setPdfShort = (b) => {
  pdfShort = !!b;
};
var subs = /* @__PURE__ */ new Set();
var KEY = "vieent-form-lang";
function getLang() {
  return cur;
}
function setLang(l, remember = true) {
  if (!LANGS.includes(l) || l === cur) return;
  cur = l;
  if (remember) {
    try {
      localStorage.setItem(KEY, l);
    } catch (e) {
    }
  }
  subs.forEach((f) => f());
}
var subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
var resetLang = () => {
  cur = "vi";
};
var fill = (s, args) => args.length ? String(s).replace(/\{(\d+)\}/g, (m, i) => args[i] == null ? "" : args[i]) : s;
function L(vi, ...args) {
  let en = EN[vi];
  let keepBi = false;
  if (Array.isArray(en)) {
    keepBi = en[1] === true;
    en = en[0];
  }
  if (cur === "vi" || en == null) return fill(vi, args);
  if (cur === "en") return fill(en, args);
  if (pdfShort && vi.length > 45) return fill(vi, args);
  return fill(keepBi ? vi : `${vi} / ${en}`, args);
}
function LE(vi, ...args) {
  const en = EN[vi];
  if (cur === "en" && en != null) return fill(Array.isArray(en) ? en[0] : en, args);
  return fill(vi, args);
}

// lib/Linkify.js
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var RE = /https?:\/\/[^\s<>"']+/gi;
var TRAIL = /[.,;:!?)\]}»”’…]+$/;
function findLinks(text) {
  const s = String(text == null ? "" : text), out = [];
  for (const m of s.matchAll(RE)) {
    const url = m[0].replace(TRAIL, "");
    if (url.length > 8) out.push({ url, start: m.index, end: m.index + url.length });
  }
  return out;
}
function LinkChips({ text }) {
  const links = findLinks(text);
  if (!links.length) return null;
  const seen = /* @__PURE__ */ new Set(), uniq = links.filter((l) => seen.has(l.url) ? false : (seen.add(l.url), true));
  return /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6, fontSize: 12.5 }, children: [
    /* @__PURE__ */ jsxs("span", { style: { color: "#17652f", fontWeight: 700 }, children: [
      "\u{1F517} ",
      L("Link ph\xE1t hi\u1EC7n"),
      " (",
      uniq.length,
      "):"
    ] }),
    uniq.slice(0, 8).map((l) => /* @__PURE__ */ jsx("a", { href: l.url, target: "_blank", rel: "noreferrer noopener", title: l.url, style: { maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: "1px solid #bfe3cb", background: "#effaf2", color: "#17652f", borderRadius: 999, padding: "2px 10px", textDecoration: "none", display: "inline-block" }, children: l.url.replace(/^https?:\/\//i, "") }, l.url)),
    uniq.length > 8 && /* @__PURE__ */ jsxs("span", { style: { color: "#777" }, children: [
      "+",
      uniq.length - 8
    ] })
  ] });
}

// lib/RightsFormPage.js
import { useEffect as useEffect5, useRef as useRef3, useState as useState6 } from "react";

// lib/personName.js
var COMPOSER_RULE_VI = "Nh\u1EADp t\xEAn th\u1EADt c\u1EE7a ng\u01B0\u1EDDi s\xE1ng t\xE1c. Nhi\u1EC1u ng\u01B0\u1EDDi s\xE1ng t\xE1c: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.";
var COMPOSER_RULE_EN = "Use the composer's real name. Several composers: separate with commas.";
var composerRule = () => getLang() === "en" ? COMPOSER_RULE_EN : getLang() === "vi" ? COMPOSER_RULE_VI : `${COMPOSER_RULE_VI} / ${COMPOSER_RULE_EN}`;
function composerError() {
  return "";
}

// lib/rightsForm.js
var rsub = (x) => getLang() === "en" ? "" : `(${x.en})`;
var RIGHTS = [
  { key: "master", get vi() {
    return L("Quy\u1EC1n B\u1EA3n ghi");
  }, en: "Master Rights", checklist: "master" },
  { key: "performing", get vi() {
    return L("Quy\u1EC1n Bi\u1EC3u di\u1EC5n");
  }, en: "Performing Rights", checklist: "vocal" },
  { key: "publishing", get vi() {
    return L("Quy\u1EC1n T\xE1c gi\u1EA3");
  }, en: "Publishing Rights", checklist: "author" }
];
var PDF_MW = 1660;
var PDF_MH = 2344;
var PDF_MH_HOLDER = 2560;
var AUDIT_H = 960;
var META_FIELDS = [
  { key: "song_title", get label() {
    return L("T\xEAn s\u1EA3n ph\u1EA9m / Product title");
  } },
  { key: "composer", get label() {
    return L("S\xE1ng t\xE1c / Composer");
  } },
  { key: "performer", get label() {
    return L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist");
  } },
  { key: "producer", get label() {
    return L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer");
  } },
  { key: "mixer", get label() {
    return L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer");
  } }
];
var str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
function cleanDeclaration(input) {
  const i = input || {};
  const errors = [];
  const bad = (key, error) => errors.push({ key, error });
  const isoOk = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x));
  const vn = (x) => x.split("-").reverse().join("/");
  const tf = isoOk(str(i.term_from, 10)) ? str(i.term_from, 10) : "", tt = isoOk(str(i.term_to, 10)) ? str(i.term_to, 10) : "";
  if (i.term === "limited" && tf && tt && tf > tt) bad("term", LE("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: ng\xE0y b\u1EAFt \u0111\u1EA7u ph\u1EA3i tr\u01B0\u1EDBc ng\xE0y k\u1EBFt th\xFAc."));
  if (i.term === "limited" && !(tf && tt) && !str(i.term_note, 200)) bad("term", LE("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: vui l\xF2ng ch\u1ECDn c\u1EA3 ng\xE0y b\u1EAFt \u0111\u1EA7u v\xE0 ng\xE0y k\u1EBFt th\xFAc."));
  const termNote = i.term === "limited" && (tf || tt) ? tf && tt ? `${vn(tf)} \u2013 ${vn(tt)}` : tf ? L("T\u1EEB {0}", vn(tf)) : L("\u0110\u1EBFn {0}", vn(tt)) : str(i.term_note, 200);
  const data = {
    song_title: str(i.song_title, 200),
    composer: str(i.composer, 200),
    performer: str(i.performer, 200),
    producer: str(i.producer, 200),
    mixer: str(i.mixer, 200),
    owned: {},
    licensed: {},
    // Round 735: the uploaded proof picture (Drive link) is added to the proof text as its own line, so the PDF / email / ticket show it as a link
    proof: [str(i.proof, 1e3), /^https?:\/\/\S+$/i.test(str(i.proof_image, 500)) ? L("\u1EA2nh minh ch\u1EE9ng: ") + str(i.proof_image, 500) : ""].filter(Boolean).join("\n").slice(0, 1e3),
    platforms: i.platforms === "all" || i.platforms === "some" ? i.platforms : "",
    platforms_note: str(i.platforms_note, 300),
    term: i.term === "perpetual" || i.term === "limited" ? i.term : "",
    term_note: termNote,
    signer_name: str(i.signer_name, 120),
    signer_role: str(i.signer_role, 120),
    licensed_until: {},
    holder_name: str(i.holder_name, 120),
    holder_email: str(i.holder_email, 120),
    contact_email: str(i.contact_email, 120)
  };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(data.contact_email)) bad("sender", LE("Vui l\xF2ng nh\u1EADp email h\u1EE3p l\u1EC7 c\u1EE7a b\u1EA1n \u2014 m\xE3 x\xE1c nh\u1EADn s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y."));
  if (!data.song_title) bad("meta", LE("Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i h\xE1t."));
  {
    const ce = composerError(data.composer);
    if (ce) bad("meta", ce);
  }
  const missing = [];
  for (const r of RIGHTS) {
    data.owned[r.key] = !!i.owned?.[r.key];
    data.licensed[r.key] = !!i.licensed?.[r.key];
    const until = str(i.licensed_until?.[r.key], 10);
    if (data.licensed[r.key] && /^\d{4}-\d{2}-\d{2}$/.test(until) && !isNaN(Date.parse(until))) data.licensed_until[r.key] = until;
    if (data.owned[r.key] && data.licensed[r.key]) bad("rights", LE('{0}: ch\u1EC9 ch\u1ECDn "s\u1EDF h\u1EEFu" ho\u1EB7c "\u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", kh\xF4ng ch\u1ECDn c\u1EA3 hai.', r.vi));
    if (!data.owned[r.key] && !data.licensed[r.key]) missing.push(r.vi);
  }
  if (missing.length) bad("rights", LE("Thi\u1EBFu x\xE1c nh\u1EADn cho {0}. Ph\u1EA3i x\xE1c nh\u1EADn \u0111\u1EE7 3 quy\u1EC1n.", missing.join(", ")));
  const anyLicensed = RIGHTS.some((r) => data.licensed[r.key]);
  if ((data.holder_name || data.holder_email) && (!data.holder_name || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(data.holder_email))) bad("holder", LE("Ch\u1EE7 s\u1EDF h\u1EEFu k\xFD \u0111i\u1EC7n t\u1EED: nh\u1EADp \u0111\u1EE7 h\u1ECD t\xEAn v\xE0 email h\u1EE3p l\u1EC7, ho\u1EB7c \u0111\u1EC3 tr\u1ED1ng c\u1EA3 hai."));
  if (!anyLicensed) {
    data.holder_name = "";
    data.holder_email = "";
  }
  if (anyLicensed && !data.platforms) bad("platforms", LE("Vui l\xF2ng ch\u1ECDn n\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p."));
  if (!data.term) bad("term", LE("Vui l\xF2ng ch\u1ECDn th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi."));
  if (!data.signer_name) data.signer_name = data.performer || data.composer || "";
  if (errors.length) return { ok: false, error: errors[0].error, errors, data };
  return { ok: true, data };
}

// lib/releaseInfoForm.js
function previewSeconds(v) {
  const s = String(v == null ? "" : v).trim().replace(/\s*(s|giây|sec)$/i, "");
  if (/^\d+(\.\d+)?$/.test(s)) return String(Math.round(Number(s)));
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
  if (!m) return String(v == null ? "" : v).trim();
  return String(m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]));
}
var TERMS_URL = "";
var COPYRIGHT_POLICY_URL = "";
var PROJECT_KINDS = [
  { key: "pitching", get label() {
    return L("Pitching & h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng");
  }, get sub() {
    return L("G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y");
  } },
  { key: "post_release", get label() {
    return L("Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh");
  }, get sub() {
    return L("G\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y");
  } },
  { key: "release_only", get label() {
    return L("Ch\u1EC9 ph\xE1t h\xE0nh / ph\xE2n ph\u1ED1i (kh\xF4ng Pitching)");
  }, get sub() {
    return L("G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c");
  } },
  { key: "urgent", get label() {
    return L("D\u1EF1 \xE1n g\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h)");
  }, get sub() {
    return L("TikTok \u2265 24h \xB7 Zing MP3 \u2265 48h (Th\u1EE9 2\u2013Th\u1EE9 5) \xB7 Meta \u2265 04 ng\xE0y");
  } }
];
var isMediaKind = (k) => k === "pitching" || k === "post_release";
var hasPackageKind = (k) => isMediaKind(k) || k === "urgent";
var SUPPORT_PACKAGES = [
  { key: "excl2", get label() {
    return L("\u0110\u1ED9c quy\u1EC1n 2 n\u0103m");
  } },
  { key: "excl3", get label() {
    return L("\u0110\u1ED9c quy\u1EC1n 3 n\u0103m");
  } },
  { key: "excl5", get label() {
    return L("\u0110\u1ED9c quy\u1EC1n 5 n\u0103m");
  } },
  { key: "perpetual", get label() {
    return L("\u0110\u1ED9c quy\u1EC1n V\u0129nh vi\u1EC5n");
  } },
  { key: "vieent", get label() {
    return L("VIEENT \u0111\u1EC1 xu\u1EA5t");
  } }
];
var FILE_FIELDS = [
  { key: "audio", label: "File audio", hint: "24bit, 48000Hz, WAV" },
  { key: "artwork", get label() {
    return L("File h\xECnh");
  }, hint: "3000x3000px" },
  { key: "mv", label: "File MV", get hint() {
    return L("n\u1EBFu c\xF3");
  } },
  { key: "dsp_photo", get label() {
    return L("H\xECnh profile DSP");
  }, get hint() {
    return L("n\u1EBFu ngh\u1EC7 s\u0129 mu\u1ED1n c\u1EADp nh\u1EADt h\xECnh profile tr\u01B0\u1EDBc khi ra m\u1EAFt");
  } }
];
var PLATFORMS = [
  { key: "spotify", label: "Spotify" },
  { key: "apple", label: "Apple Music" },
  { key: "zing", label: "Zing MP3" },
  { key: "nct", label: "NCT" },
  { key: "tiktok", label: "TikTok" },
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "youtube", label: "YouTube" }
];
var REQUIRED_PLATFORMS = ["spotify", "apple"];
var PROMO_FIELDS = [
  { key: "artist_photo", label: "Artist Photo", get hint() {
    return L("b\u1ED9 \u1EA3nh ngh\u1EC7 s\u0129 ch\u1EA5t l\u01B0\u1EE3ng cao");
  } },
  { key: "mv_photo", label: "MV Photo", get hint() {
    return L("\u1EA3nh h\u1EADu tr\u01B0\u1EDDng, stills t\u1EEB MV");
  } },
  { key: "bts", label: "Behind The Scenes", get hint() {
    return L("clip / h\xECnh h\u1EADu tr\u01B0\u1EDDng thu \xE2m, quay MV");
  } },
  { key: "short_video", label: "Short Video / Lipsync TikTok", get hint() {
    return L("video ng\u1EAFn qu\u1EA3ng b\xE1 tr\u01B0\u1EDBc/sau ph\xE1t h\xE0nh");
  } },
  { key: "cta", label: "CTA Video / Audio", get hint() {
    return L("video k\xEAu g\u1ECDi fan tr\xEAn t\u1EA5t c\u1EA3 n\u1EC1n t\u1EA3ng");
  } },
  { key: "media_plan", get label() {
    return L("K\u1EBF ho\u1EA1ch truy\u1EC1n th\xF4ng");
  }, get hint() {
    return L("master plan / timeline, n\u1EBFu c\xF3");
  } },
  { key: "design_file", get label() {
    return L("File h\xECnh thi\u1EBFt k\u1EBF");
  }, hint: "psd / tiff" }
];
var DIRECTION_FIELDS = [
  { key: "goal", get label() {
    return L("M\u1EE5c ti\xEAu v\xE0 \xFD \u0111\u1ECBnh");
  }, get hint() {
    return L("L\xFD do th\u1EF1c hi\u1EC7n d\u1EF1 \xE1n, th\xF4ng \u0111i\u1EC7p ch\xEDnh, c\u1EA3m x\xFAc mong mu\u1ED1n mang \u0111\u1EBFn cho ng\u01B0\u1EDDi nghe.");
  } },
  { key: "style", get label() {
    return L("Phong c\xE1ch & c\xE1ch ti\u1EBFp c\u1EADn");
  }, get hint() {
    return L("M\xE0u s\u1EAFc \xE2m nh\u1EA1c, ch\u1EA5t li\u1EC7u / k\u1EF9 thu\u1EADt s\u1EA3n xu\u1EA5t, s\u1EF1 th\u1EED nghi\u1EC7m ho\u1EB7c pha tr\u1ED9n phong c\xE1ch.");
  } },
  { key: "story", get label() {
    return L("\xDD ngh\u0129a v\xE0 c\xE2u chuy\u1EC7n");
  }, get hint() {
    return L("Nh\u1EEFng suy ngh\u0129, c\u1EA3m x\xFAc, c\xE2u chuy\u1EC7n truy\u1EC1n c\u1EA3m h\u1EE9ng g\u1EEDi g\u1EAFm trong t\xE1c ph\u1EA9m.");
  } }
];
var DESIGN_FIELDS = [
  { key: "spotify_video", label: "Spotify Video Banner", get hint() {
    return L("16:9 \xB7 .MOV/.MP4 \xB7 t\u1ED1i \u0111a 30 gi\xE2y \xB7 t\u1ED1i \u0111a 500MB \xB7 t\u1ED1i thi\u1EC3u 1280x720 \xB7 \xE2m thanh chu\u1EA9n h\xF3a theo Spotify");
  } },
  { key: "spotify_image", label: "Spotify Image Banner", get hint() {
    return L("1.91:1 \xB7 800x418 \u2192 1200x628 px \xB7 .JPG \xB7 t\u1ED1i \u0111a 1MB");
  } },
  { key: "zing_psd", label: "Zing MP3", get hint() {
    return L("file PSD (Zing t\u1EF1 resize theo chu\u1EA9n hi\u1EC3n th\u1ECB)");
  } },
  { key: "nct", get label() {
    return L("Nh\u1EA1c C\u1EE7a Tui (NCT)");
  }, hint: "1280 x 256 px" },
  { key: "cta_clip", label: "Call-to-action video clip / audio", get hint() {
    return L("Zing MP3 / NCT / Spotify (khi BTV n\u1EC1n t\u1EA3ng y\xEAu c\u1EA7u)");
  } }
];
var str2 = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
var isoDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x));
var link = (v) => {
  let x = str2(String(v == null ? "" : v).replace(/[\u200b-\u200d\u2060\ufeff]/g, ""), 500);
  x = x.replace(/\uff1a/g, ":").replace(/\uff0f/g, "/").replace(/[\u00a0\u2000-\u200a\u202a-\u202f\u205f\u3000]/g, " ").trim();
  x = x.replace(/(^|\s)(https?)\s*:?\s*\/{1,3}\s*(?=[a-z0-9])/i, (m0, a, h) => a + h.toLowerCase() + "://");
  const m = x.match(/https?:\/\/\S+/i);
  const sp = x.match(/^spotify:(artist|album|track|user|playlist|show|episode):([A-Za-z0-9]+)$/i);
  if (sp) x = `https://open.spotify.com/${sp[1].toLowerCase()}/${sp[2]}`;
  else if (m && m.index > 0) x = m[0].replace(/[)>\]"'”’,.;]+$/, "");
  else if (!/^https?:\/\//i.test(x) && (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*/i.test(x) || /^www\.[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(x))) x = "https://" + x;
  return x;
};
var mapLinks = (src, fields) => Object.fromEntries(fields.map((f) => [f.key, link(src?.[f.key])]));
function workingDaysBetween(from, to) {
  let n = 0;
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (d < end) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w !== 0 && w !== 6) n += 1;
  }
  return n;
}
function deadlineCheck(kind, releaseIso, now = /* @__PURE__ */ new Date()) {
  if (!isoDate(releaseIso || "")) return { level: "info", text: L("Ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi d\u1EF1 \xE1n.") };
  const rel = /* @__PURE__ */ new Date(releaseIso + "T00:00:00");
  const days = Math.round((rel - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  if (days < 0) return { level: "warn", past: true, text: L("Ng\xE0y ph\xE1t h\xE0nh {0} \u0111\xE3 qua. B\u1EA1n v\u1EABn c\xF3 th\u1EC3 g\u1EEDi, nh\u01B0ng h\xE3y ki\u1EC3m tra l\u1EA1i ng\xE0y ph\xE1t h\xE0nh.", releaseIso.split("-").reverse().join("/")) };
  if (kind === "pitching") return days >= 14 ? { level: "ok", text: L("C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n Pitching (t\u1ED1i thi\u1EC3u 14 ng\xE0y).", days) } : { level: "warn", late: true, text: L("Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Pitching c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.", days) };
  if (kind === "post_release") return days >= 4 ? { level: "ok", text: L("C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh).", days) } : { level: "warn", late: true, text: L("Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.", days) };
  if (kind === "release_only") {
    const w = workingDaysBetween(now, rel);
    return w >= 4 ? { level: "ok", text: L("C\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c).", w) } : { level: "warn", text: L("Ch\u1EC9 c\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 d\u1EF1 \xE1n ch\u1EC9 ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.", w), late: true };
  }
  if (kind === "urgent") return { level: "info", text: L("D\u1EF1 \xE1n g\u1EA5p: th\u1EDDi h\u1EA1n t\xF9y n\u1EC1n t\u1EA3ng \u2014 TikTok \u2265 24h, Zing MP3 \u2265 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2\u2013Th\u1EE9 5), Meta \u2265 04 ng\xE0y.") };
  return { level: "info", text: L("Ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi.") };
}
var isDeliverOnly = (a) => !!a.project_kind && !isMediaKind(a.project_kind);
var RELEASE_TYPE_KEYS = ["Single", "EP", "Album"];
function restFilled(a) {
  const n = (o) => Object.values(o || {}).filter((v) => String(v || "").trim()).length;
  return n(a.promo) + n(a.direction) + (a.project_kind === "pitching" ? n(a.design) : 0);
}
var cleanTrackRights = (r) => {
  const x = r && typeof r === "object" ? r : {};
  const keys = ["master", "performing", "publishing"];
  const pick = (g) => Object.fromEntries(keys.filter((k) => x[g] && x[g][k] === true).map((k) => [k, true]));
  const owned = pick("owned"), licensed = pick("licensed");
  keys.forEach((k) => {
    if (owned[k] && licensed[k]) delete licensed[k];
  });
  const d = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "";
  const out = { owned, licensed, platforms: x.platforms === "all" || x.platforms === "some" ? x.platforms : "", platforms_note: String(x.platforms_note || "").slice(0, 300).trim(), term: x.term === "perpetual" || x.term === "limited" ? x.term : "", term_from: d(x.term_from), term_to: d(x.term_to), proof: String(x.proof || "").slice(0, 500).trim() };
  return out.platforms || out.term || out.proof || Object.keys(owned).length || Object.keys(licensed).length ? out : null;
};
function cleanReleaseInfo(input, opts = {}) {
  const i = input || {};
  const kind = PROJECT_KINDS.some((k) => k.key === i.project_kind) ? i.project_kind : "";
  const genres = (Array.isArray(i.genres) ? i.genres : []).map((g) => str2(g, 60)).filter(Boolean).slice(0, 2);
  const profiles = (Array.isArray(i.profiles) ? i.profiles : []).map((r) => ({ p: PLATFORMS.some((x) => x.key === r?.p) ? r.p : "", url: link(r?.url) })).filter((r) => r.p && r.url).slice(0, 16);
  const d = {
    song_title: str2(i.song_title, 200),
    performer: str2(i.performer, 200),
    composer: str2(i.composer, 200),
    producer: str2(i.producer, 200),
    mixer: str2(i.mixer, 200),
    lyricist: str2(i.lyricist, 200),
    featuring: str2(i.featuring, 200),
    genres,
    project_kind: kind,
    release_date: isoDate(str2(i.release_date, 10)) ? str2(i.release_date, 10) : "",
    release_time: /^\d{2}:\d{2}$/.test(str2(i.release_time, 5)) ? str2(i.release_time, 5) : "",
    preview_time: previewSeconds(str2(i.preview_time, 40)),
    tiktok_demo_date: isoDate(str2(i.tiktok_demo_date, 10)) ? str2(i.tiktok_demo_date, 10) : "",
    // Round 735: up to 4 extra preview times (beside the main one); "Link sound demo" rows when the TikTok demo date is already past
    preview_extra: (Array.isArray(i.preview_extra) ? i.preview_extra : []).map((x) => previewSeconds(str2(x, 40))).filter(Boolean).slice(0, 4),
    demo_links: (Array.isArray(i.demo_links) ? i.demo_links : []).map((x) => link(x)).filter(Boolean).slice(0, 10),
    lyrics: str2(i.lyrics, 2e4),
    profile_links: str2(i.profile_links, 1500),
    profiles,
    profile_returning: i.profile_returning === true,
    audio_kind: i.audio_kind === "demo" ? "demo" : "final",
    artwork_kind: i.artwork_kind === "demo" ? "demo" : "final",
    files: mapLinks(i.files, FILE_FIELDS),
    promo: mapLinks(i.promo, PROMO_FIELDS),
    design: kind === "pitching" ? mapLinks(i.design, DESIGN_FIELDS) : {},
    direction: Object.fromEntries(DIRECTION_FIELDS.map((f) => [f.key, str2(i.direction?.[f.key], 2e3)])),
    contact_email: str2(i.contact_email, 120),
    sender_name: str2(i.sender_name, 120),
    sender_role: str2(i.sender_role, 120),
    note: str2(i.note, 3e3),
    label: str2(i.label, 120),
    release_type: RELEASE_TYPE_KEYS.includes(i.release_type) ? i.release_type : "",
    deliver_only: !!kind && !isMediaKind(kind),
    support_package: hasPackageKind(kind) ? SUPPORT_PACKAGES.some((p) => p.key === i.support_package) ? i.support_package : "vieent" : ""
  };
  d.tracks = d.release_type === "EP" || d.release_type === "Album" ? (Array.isArray(i.tracks) ? i.tracks : []).map((t) => {
    const o = typeof t === "string" ? { title: t } : t || {};
    return { title: str2(o.title, 200), performer: str2(o.performer == null ? d.performer : o.performer, 200), featuring: str2(o.featuring, 200), preview_time: previewSeconds(str2(o.preview_time, 40)), preview_extra: (Array.isArray(o.preview_extra) ? o.preview_extra : []).map((x) => previewSeconds(str2(x, 40))).filter(Boolean).slice(0, 4), rights_note: str2(o.rights_note, 600), rights: cleanTrackRights(o.rights), composer: str2(o.composer, 200), lyricist: str2(o.lyricist, 200), producer: str2(o.producer, 200), mixer: str2(o.mixer, 200), lyrics: str2(o.lyrics, 2e4) };
  }).filter((t) => t.title).slice(0, 40) : [];
  d.late_ack = i.late_ack === true;
  {
    const a = i.ai_tagging && typeof i.ai_tagging === "object" ? i.ai_tagging : {};
    const pt = { song: a.parts?.song === true, beat: a.parts?.beat === true, vocal: a.parts?.vocal === true };
    let level = ["none", "some", "all"].includes(a.level) ? a.level : "";
    if (level === "some" && pt.song && pt.beat && pt.vocal) level = "all";
    const join = (...xs) => xs.map((x) => String(x || "").trim()).filter(Boolean).join(" / ");
    const credits = level === "some" ? { ...pt.song ? { song: join(d.composer, d.lyricist) } : {}, ...pt.beat ? { beat: join(d.producer, d.mixer) } : {}, ...pt.vocal ? { vocal: join(d.performer, d.featuring) } : {} } : {};
    const evs = ["choose_none", "choose_some", "choose_all", "reenter_human", "decline_human", "tick_song", "tick_beat", "tick_vocal"];
    const events = (Array.isArray(a.events) ? a.events : []).filter((e) => e && evs.includes(e.ev)).slice(-30).map((e) => ({ ev: e.ev, at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(e.at || "")) ? String(e.at) : "" }));
    d.ai_tagging = { level, parts: level === "some" ? pt : { song: false, beat: false, vocal: false }, credits, events };
  }
  if (d.deliver_only) {
    d.promo = {};
    d.direction = {};
    d.design = {};
  }
  const errors = [];
  const bad = (key, error, target) => errors.push({ key, error, ...target ? { target } : {} });
  if (opts.intro) {
    if (!d.label) bad("intro", LE("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
    if (!d.release_type) bad("intro", LE("Vui l\xF2ng ch\u1ECDn lo\u1EA1i h\xECnh: Single / EP / Album."));
    else if ((d.release_type === "EP" || d.release_type === "Album") && d.tracks.length < (d.release_type === "Album" ? 6 : 4)) bad("intro", LE("Vui l\xF2ng nh\u1EADp tracklist c\u1EE7a {0} (\xEDt nh\u1EA5t {1} track).", d.release_type, d.release_type === "Album" ? 6 : 4));
  }
  if (!d.song_title) bad("meta", LE("Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i h\xE1t."));
  if (!d.performer) bad("meta", LE("Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y."));
  if (!d.composer) bad("meta", LE("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi s\xE1ng t\xE1c."));
  {
    const ce = composerError(d.composer);
    if (ce && d.composer) bad("meta", ce);
    const te = d.tracks.map((t, n) => composerError(t.composer, LE("Track {0} \u2013 S\xE1ng t\xE1c", n + 1))).find(Boolean);
    if (te) bad("tracks", te);
  }
  if (!d.profile_returning) {
    const miss = REQUIRED_PLATFORMS.filter((k) => !d.profiles.some((r) => r.p === k));
    if (miss.length) bad("extra", LE('Vui l\xF2ng th\xEAm link profile ngh\u1EC7 s\u0129 tr\xEAn {0} (ho\u1EB7c t\xEDch "\u0110\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y").', miss.map((k) => PLATFORMS.find((x) => x.key === k).label).join(LE(" v\xE0 "))));
  }
  if (opts.intro) {
    const t = d.ai_tagging;
    if (!t.level) bad("ai_tagging", LE("Vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging: s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI hay kh\xF4ng."));
    else if (t.level === "some" && !(t.parts.song || t.parts.beat || t.parts.vocal)) bad("ai_tagging", LE("Vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI."));
    else if (t.level === "all") bad("ai_tagging", LE("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI. Vui l\xF2ng s\u1EED d\u1EE5ng vocal th\u1EADt ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng."));
  }
  if (!kind) bad("time", LE("Vui l\xF2ng ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n (Pitching / Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh / ch\u1EC9 ph\xE1t h\xE0nh / g\u1EA5p)."));
  if (!d.release_date) bad("time", LE("Vui l\xF2ng ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh."));
  if (!d.files.audio || !d.files.artwork) bad("files", LE("Vui l\xF2ng th\xEAm link ho\u1EB7c t\u1EA3i l\xEAn File audio v\xE0 File h\xECnh (artwork) \u2014 hai m\u1EE5c n\xE0y b\u1EAFt bu\u1ED9c."));
  if (kind && d.release_date) {
    const dlc = deadlineCheck(kind, d.release_date, opts.now);
    if (dlc.late && !d.late_ack) bad("time", LE("Ng\xE0y ph\xE1t h\xE0nh ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n g\u1EEDi t\u1ED1i thi\u1EC3u. Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn \u0111\xE3 hi\u1EC3u \u1EDF m\u1EE5c Th\u1EDDi gian ph\xE1t h\xE0nh."));
  }
  if (d.contact_email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(d.contact_email)) bad("sender", LE("Email li\xEAn h\u1EC7 kh\xF4ng h\u1EE3p l\u1EC7."));
  d.demo_links.forEach((v, i2) => {
    if (!/^https?:\/\/\S+$/i.test(v)) bad("time", LE("Link sound demo {0} ph\u1EA3i l\xE0 \u0111\u01B0\u1EDDng link b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", i2 + 1), `fld-demo-${i2}`);
  });
  const badBoxes = (src, fields, group, sec2) => fields.forEach((f) => {
    const v = src?.[f.key];
    if (v && !/^https?:\/\//i.test(v)) bad(sec2, LE("\xD4 link \u201C{0}\u201D ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", f.label) + ` (\xAB${String(v).slice(0, 40)}\xBB)`, `fld-${group}.${f.key}`);
  });
  badBoxes(d.files, FILE_FIELDS, "files", "files");
  badBoxes(d.promo, PROMO_FIELDS, "promo", "promo");
  badBoxes(d.design, DESIGN_FIELDS, "design", "promo");
  {
    const seen = {};
    d.profiles.forEach((r) => {
      const n = seen[r.p] = (seen[r.p] ?? -1) + 1;
      if (r.url && !/^https?:\/\//i.test(r.url)) bad("extra", LE("Link profile {0} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", (PLATFORMS.find((x) => x.key === r.p) || {}).label || r.p) + ` (\xAB${String(r.url).slice(0, 40)}\xBB)`, `fld-profile-${r.p}-${n}`);
    });
  }
  if (errors.length) return { ok: false, error: errors[0].error, errors };
  return { ok: true, data: d };
}

// lib/pdfImage.js
function jpegToPdf(jpegBytes, w, h, links = []) {
  const pw = 595, ph = Math.round(595 * h / w), sc = pw / w;
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let len = 0;
  const push = (x) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    parts.push(b);
    len += b.length;
  };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const obj = (n, body) => {
    offsets[n] = len;
    push(`${n} 0 obj
`);
    body();
    push("\nendobj\n");
  };
  const annots = links.length ? ` /Annots [${links.map((_, i) => `${6 + i} 0 R`).join(" ")}]` : "";
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R${annots} >>`));
  obj(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>
stream
`);
    push(jpegBytes);
    push("\nendstream");
  });
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5, () => push(`<< /Length ${content.length} >>
stream
${content}
endstream`));
  links.forEach((L2, i) => {
    const uri = encodeURI(String(L2.url)).replace(/([\\()])/g, "\\$1");
    const r = [L2.x * sc, ph - (L2.y + L2.h) * sc, (L2.x + L2.w) * sc, ph - L2.y * sc].map((v) => v.toFixed(2)).join(" ");
    obj(6 + i, () => push(`<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`));
  });
  const total = 6 + links.length;
  const xref = len;
  push(`xref
0 ${total}
0000000000 65535 f 
` + Array.from({ length: total - 1 }, (_, k) => String(offsets[k + 1]).padStart(10, "0") + " 00000 n \n").join(""));
  push(`trailer
<< /Size ${total} /Root 1 0 R >>
startxref
${xref}
%%EOF`);
  const out = new Uint8Array(len);
  let p = 0;
  for (const b of parts) {
    out.set(b, p);
    p += b.length;
  }
  return out;
}
function jpegsToPdf(pages) {
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let len = 0;
  const push = (x) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    parts.push(b);
    len += b.length;
  };
  const n = pages.length;
  let nextId = 3 + 3 * n;
  const annotIds = pages.map((pg) => (pg.links || []).map(() => nextId++));
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const obj = (k, body) => {
    offsets[k] = len;
    push(`${k} 0 obj
`);
    body();
    push("\nendobj\n");
  };
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}] /Count ${n} >>`));
  pages.forEach((pg, i) => {
    const pw = 595, ph = Math.round(595 * pg.h / pg.w);
    const annots = annotIds[i].length ? ` /Annots [${annotIds[i].map((k) => `${k} 0 R`).join(" ")}]` : "";
    obj(3 + 3 * i, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${4 + 3 * i} 0 R >> >> /Contents ${5 + 3 * i} 0 R${annots} >>`));
    obj(4 + 3 * i, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>
stream
`);
      push(pg.bytes);
      push("\nendstream");
    });
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(5 + 3 * i, () => push(`<< /Length ${content.length} >>
stream
${content}
endstream`));
  });
  pages.forEach((pg, i) => {
    const pw = 595, ph = Math.round(595 * pg.h / pg.w), sc = pw / pg.w;
    (pg.links || []).forEach((L2, j) => {
      const uri = encodeURI(String(L2.url)).replace(/([\\()])/g, "\\$1");
      const r = [L2.x * sc, ph - (L2.y + L2.h) * sc, (L2.x + L2.w) * sc, ph - L2.y * sc].map((v) => v.toFixed(2)).join(" ");
      obj(annotIds[i][j], () => push(`<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`));
    });
  });
  const total = nextId;
  const xref = len;
  push(`xref
0 ${total}
0000000000 65535 f 
` + Array.from({ length: total - 1 }, (_, k) => String(offsets[k + 1]).padStart(10, "0") + " 00000 n \n").join(""));
  push(`trailer
<< /Size ${total} /Root 1 0 R >>
startxref
${xref}
%%EOF`);
  const out = new Uint8Array(len);
  let q = 0;
  for (const b of parts) {
    out.set(b, q);
    q += b.length;
  }
  return out;
}

// lib/releaseInfoPdf.js
var W = 1240;
var H = 1754;
var M = 90;
var PANEL = "#fdf3ea";
var PANEL_LINE = "#f1d9c6";
var BAR = "#f9e3d0";
var DOT = "#d9c3b0";
var ORG = "#e8620c";
var rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
function wrap(c, text, maxW) {
  const out = [];
  String(text).split("\n").forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      return;
    }
    let cur2 = "";
    for (const w of words) {
      const t = cur2 ? cur2 + " " + w : w;
      if (c.measureText(t).width > maxW && cur2) {
        out.push(cur2);
        cur2 = w;
      } else cur2 = t;
    }
    if (cur2) out.push(cur2);
  });
  return out;
}
function wrapRich(c, text, maxW) {
  const lines = [];
  const sp = c.measureText(" ").width;
  String(text).split("\n").forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push([]);
      return;
    }
    let cur2 = [], curW = 0;
    const flush = () => {
      if (cur2.length) lines.push(cur2);
      cur2 = [];
      curW = 0;
    };
    for (const w of words) {
      const url = /^https?:\/\//i.test(w) ? w.replace(/[.,;:!?)\]]+$/, "") : "";
      const ww = c.measureText(w).width;
      if (ww > maxW) {
        flush();
        let piece = "";
        for (const ch of w) {
          if (piece && c.measureText(piece + ch).width > maxW) {
            lines.push([{ t: piece, url }]);
            piece = ch;
          } else piece += ch;
        }
        cur2 = [{ t: piece, url }];
        curW = c.measureText(piece).width;
        continue;
      }
      const add = cur2.length ? sp + ww : ww;
      if (cur2.length && curW + add > maxW) {
        flush();
        cur2 = [{ t: w, url }];
        curW = ww;
      } else {
        cur2.push({ t: w, url });
        curW += add;
      }
    }
    flush();
  });
  return lines;
}
async function buildInfoPdf(blocks, family = typeof document !== "undefined" && getComputedStyle(document.body).fontFamily || "Arial, sans-serif") {
  try {
    await Promise.all(["400", "600", "700", "800"].map((w) => document.fonts.load(`${w} 24px ${family}`, "Th\xF4ng tin ph\xE1t h\xE0nh")));
  } catch (e) {
  }
  const pages = [];
  const linksByPage = [];
  let canvas, c, y;
  const newPage = () => {
    canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    c = canvas.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    c.fillStyle = ORG;
    c.font = `800 22px ${family}`;
    c.fillText("VIEENT", M, 56);
    rr(c, M - 34, 84, W - 2 * (M - 34), H - 84 - 54, 26);
    c.fillStyle = PANEL;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = PANEL_LINE;
    c.stroke();
    pages.push(canvas);
    linksByPage.push([]);
    y = M + 34;
  };
  const ensure = (h) => {
    if (y + h > H - M - 20) newPage();
  };
  const F = (w, s) => `${w} ${s}px ${family}`;
  const drawLine = (tokens, x, baseY, font, color) => {
    c.font = font;
    const sp = c.measureText(" ").width;
    let cx = x;
    tokens.forEach((tk, i) => {
      if (i) cx += sp;
      const w = c.measureText(tk.t).width;
      c.fillStyle = tk.url ? "#1d4ed8" : color;
      c.fillText(tk.t, cx, baseY);
      if (tk.url) {
        c.fillRect(cx, baseY + 4, w, 2);
        linksByPage[linksByPage.length - 1].push({ x: cx, y: baseY - 24, w, h: 34, url: tk.url });
      }
      cx += w;
    });
    c.fillStyle = color;
  };
  newPage();
  for (const b of blocks) {
    if (b.t === "gap") {
      y += 14;
      continue;
    }
    if (b.t === "title") {
      ensure(80);
      c.fillStyle = "#111";
      c.font = F(800, 46);
      wrap(c, b.text, W - 2 * M).forEach((l) => {
        c.fillText(l, M, y + 40);
        y += 58;
      });
      y += 6;
      continue;
    }
    if (b.t === "sub") {
      ensure(60);
      c.fillStyle = "#555";
      c.font = F(600, 28);
      wrap(c, b.text, W - 2 * M).forEach((l) => {
        c.fillText(l, M, y + 28);
        y += 40;
      });
      y += 12;
      continue;
    }
    if (b.t === "h1") {
      c.font = F(800, 27);
      const ls2 = wrap(c, String(b.text).toUpperCase(), W - 2 * M);
      ensure(60 + ls2.length * 38);
      y += 22;
      c.fillStyle = ORG;
      ls2.forEach((l) => {
        c.fillText(l, M, y + 28);
        y += 38;
      });
      c.fillStyle = PANEL_LINE;
      c.fillRect(M, y + 4, W - 2 * M, 3);
      y += 20;
      continue;
    }
    if (b.t === "h2") {
      c.font = F(800, 25);
      const ls2 = wrap(c, String(b.text).toUpperCase(), W - 2 * M - 40);
      ensure(60 + ls2.length * 34);
      y += 12;
      const bh = ls2.length * 34 + 18;
      rr(c, M, y, W - 2 * M, bh, 12);
      c.fillStyle = BAR;
      c.fill();
      c.fillStyle = ORG;
      ls2.forEach((l, i) => c.fillText(l, M + 20, y + 34 + i * 34));
      y += bh + 14;
      continue;
    }
    if (b.t === "kv") {
      c.font = F(700, 23);
      const kl = wrap(c, b.k, 300);
      c.font = F(700, 23);
      const vl = wrapRich(c, b.v, W - 2 * M - 330);
      const lines = Math.max(kl.length, vl.length);
      ensure(lines * 32 + 12);
      c.fillStyle = "#555";
      c.font = F(400, 23);
      kl.forEach((l, i) => c.fillText(l, M, y + 24 + i * 32));
      c.fillStyle = "#111";
      vl.forEach((l, i) => drawLine(l, M + 330, y + 24 + i * 32, F(700, 23), "#111"));
      c.save();
      c.setLineDash([3, 6]);
      c.lineWidth = 2;
      c.strokeStyle = DOT;
      c.beginPath();
      c.moveTo(M, y + lines * 32 + 8);
      c.lineTo(W - M, y + lines * 32 + 8);
      c.stroke();
      c.restore();
      y += lines * 32 + 16;
      continue;
    }
    const bullet = b.t === "bullet";
    c.font = F(400, 23);
    const ls = wrapRich(c, b.text || "", W - 2 * M - (bullet ? 34 : 0));
    ls.forEach((l, i) => {
      ensure(34);
      c.fillStyle = "#111";
      c.font = F(400, 23);
      if (bullet && i === 0) c.fillText("\u2022", M + 8, y + 24);
      drawLine(l, M + (bullet ? 34 : 0), y + 24, F(400, 23), "#111");
      y += l.length ? 32 : 18;
    });
    y += bullet ? 4 : 6;
  }
  const out = [];
  for (let pi = 0; pi < pages.length; pi++) {
    const cv = pages[pi];
    const blob = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.85));
    out.push({ bytes: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height, links: linksByPage[pi] });
  }
  return jpegsToPdf(out);
}

// lib/rightsPdf.js
var OR = "#f26a0f";
var OR_DK = "#c2410c";
var OUT_W = 1240;
function rr2(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fit(c, text, maxW) {
  let t = String(text || "");
  if (c.measureText(t).width <= maxW) return t;
  while (t.length > 1 && c.measureText(t + "\u2026").width > maxW) t = t.slice(0, -1);
  return t + "\u2026";
}
function wrap2(c, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur2 = "";
  for (const w of words) {
    const t = cur2 ? cur2 + " " + w : w;
    if (c.measureText(t).width > maxW && cur2) {
      lines.push(cur2);
      cur2 = w;
    } else cur2 = t;
  }
  if (cur2) lines.push(cur2);
  return lines;
}
async function renderRightsCanvas(d, sigCanvas, family, audit) {
  const fam = family || "Arial, sans-serif";
  try {
    await Promise.all(["400", "600", "700", "800"].map((w) => document.fonts.load(`${w} 24px ${fam}`, "Khai b\xE1o b\u1EA3n quy\u1EC1n")));
  } catch (e) {
  }
  const tmp = document.createElement("canvas").getContext("2d");
  tmp.font = `600 24px ${fam}`;
  const platLines = d.platforms === "some" && d.platforms_note ? wrap2(tmp, d.platforms_note, 1300).slice(0, 3) : [];
  const termLines = d.term === "limited" && d.term_note ? wrap2(tmp, L("Th\u1EDDi h\u1EA1n: ") + d.term_note, 1300).slice(0, 3) : [];
  const shiftP = platLines.length ? platLines.length * 34 + 10 : 0, shiftT = termLines.length ? termLines.length * 34 + 10 : 0, S = shiftP + shiftT;
  tmp.font = `600 24px ${fam}`;
  const proofLines = d.proof ? wrapRich(tmp, L("Minh ch\u1EE9ng quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p: ") + d.proof, 1475).slice(0, 6) : [];
  const P = Math.max(0, proofLines.length - 2) * 32;
  const MW = PDF_MW, BASE_H = (d.holder_name ? PDF_MH_HOLDER : PDF_MH) + S + P, MH = BASE_H + (audit ? AUDIT_H : 0);
  const canvas = document.createElement("canvas");
  canvas.width = OUT_W;
  canvas.height = Math.round(OUT_W * MH / MW);
  const c = canvas.getContext("2d");
  c.scale(OUT_W / MW, OUT_W / MW);
  const pdfLinks = [];
  const F = (w, s) => `${w} ${s}px ${fam}`;
  c.fillStyle = "#fafafa";
  c.fillRect(0, 0, MW, MH);
  c.textBaseline = "alphabetic";
  c.fillStyle = "#111";
  c.font = F(800, 28);
  c.textAlign = "left";
  c.fillText("VIEENT", 92, 100);
  c.fillStyle = "#555";
  c.font = F(600, 24);
  c.textAlign = "right";
  c.fillText(L("H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi"), 1567, 100);
  c.textAlign = "left";
  c.fillStyle = OR;
  rr2(c, 92, 131, 275, 56, 28);
  c.fill();
  c.fillStyle = "#fff";
  c.font = F(800, 26);
  c.fillText(L("FORM KHAI B\xC1O"), 115, 168);
  c.fillStyle = "#111";
  c.font = F(800, 70);
  c.fillText(L("Khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc m\u1EDBi"), 92, 265);
  c.fillStyle = "#555";
  c.font = F(400, 32);
  c.fillText(fit(c, L("S\u1EA3n ph\u1EA9m: {0} \u2014 {1}{2}", d.song_title || "\u2014", d.performer || "\u2014", d.release_date ? L("  \xB7  Ng\xE0y ph\xE1t h\xE0nh: ") + String(d.release_date).split("-").reverse().join("/") : ""), 1475), 92, 325);
  const card3 = (y, h, n, title) => {
    c.fillStyle = "#fff";
    c.strokeStyle = "#ececec";
    c.lineWidth = 2;
    rr2(c, 92, y, 1475, h, 28);
    c.fill();
    c.stroke();
    c.fillStyle = "#fdeadd";
    c.beginPath();
    c.arc(155, y + 54, 26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = OR_DK;
    c.font = F(800, 24);
    c.textAlign = "center";
    c.fillText(String(n), 155, y + 63);
    c.textAlign = "left";
    c.fillStyle = "#111";
    c.font = F(700, 36);
    c.fillText(title, 200, y + 68);
  };
  const box = (x2, y, w, h, label, sub, on) => {
    c.fillStyle = "#fff";
    c.strokeStyle = "#f5d9c3";
    c.lineWidth = 2;
    rr2(c, x2, y, w, h, 12);
    c.fill();
    c.stroke();
    const cy = sub ? y + h / 2 : y + h / 2;
    c.strokeStyle = on ? OR : "#666";
    c.lineWidth = 2.5;
    c.fillStyle = on ? OR : "#fff";
    rr2(c, x2 + 22, cy - 12, 24, 24, 5);
    c.fill();
    c.stroke();
    if (on) {
      c.strokeStyle = "#fff";
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(x2 + 27, cy);
      c.lineTo(x2 + 32.5, cy + 6);
      c.lineTo(x2 + 42, cy - 6);
      c.stroke();
    }
    c.fillStyle = "#222";
    c.font = F(700, 28);
    if (sub) {
      c.fillText(label, x2 + 64, y + 38);
      c.fillStyle = "#666";
      c.font = F(400, 24);
      c.fillText(sub, x2 + 64, y + 70);
    } else c.fillText(label, x2 + 64, cy + 10);
  };
  card3(367, 412, 1, L("Th\xF4ng tin metadata"));
  const rows = [[L("T\xEAn b\xE0i h\xE1t:"), d.song_title], [L("S\xE1ng t\xE1c:"), d.composer], [L("Tr\xECnh b\xE0y:"), d.performer], ["Producer:", d.producer], ["Mixer:", d.mixer]];
  rows.forEach(([k, v], i) => {
    const y = 497 + i * 60;
    c.fillStyle = "#222";
    c.font = F(700, 28);
    c.fillText(k, 131, y);
    c.fillStyle = OR_DK;
    c.font = F(700, 30);
    c.fillText(fit(c, v, 1130), 379, y - 6);
    c.strokeStyle = "#999";
    c.lineWidth = 1.5;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(379, y + 8);
    c.lineTo(1528, y + 8);
    c.stroke();
    c.setLineDash([]);
  });
  card3(805, 947 + S, 2, L("X\xE1c nh\u1EADn quy\u1EC1n"));
  c.fillStyle = "#fdf1e8";
  c.strokeStyle = "#f5d9c3";
  c.lineWidth = 2;
  rr2(c, 130, 907, 1399, 814 + S, 22);
  c.fill();
  c.stroke();
  c.fillStyle = "#222";
  c.font = F(400, 30);
  c.fillText(L("T\xF4i cam k\u1EBFt c\xF3 "), 157, 960);
  let x = 157 + c.measureText(L("T\xF4i cam k\u1EBFt c\xF3 ")).width;
  c.font = F(800, 30);
  c.fillText(L("\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n"), x, 960);
  x += c.measureText(L("\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n")).width;
  c.font = F(400, 30);
  c.fillText(L(" \u0111\u1EC3 ph\xE1t h\xE0nh ca kh\xFAc n\xE0y, g\u1ED3m:"), x, 960);
  c.font = F(700, 30);
  c.fillText(L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:"), 157, 1018);
  RIGHTS.forEach((r, i) => box(157 + i * 453, 1039, 439, 88, r.vi, rsub(r), !!d.owned?.[r.key]));
  c.fillStyle = "#222";
  c.font = F(700, 30);
  c.fillText(L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:"), 157, 1172);
  RIGHTS.forEach((r, i) => box(157 + i * 453, 1193, 439, 88, r.vi, rsub(r), !!d.licensed?.[r.key]));
  const fd = (iso) => iso ? iso.split("-").reverse().join("/") : "";
  RIGHTS.forEach((r, i) => {
    if (!d.licensed?.[r.key] || !d.licensed_until?.[r.key]) return;
    c.fillStyle = OR_DK;
    c.font = F(700, 26);
    c.fillText(L("Th\u1EDDi h\u1EA1n: {0}", fd(d.licensed_until[r.key])), 157 + i * 453 + 22, 1313);
  });
  c.save();
  c.translate(0, 44);
  c.fillStyle = "#fde3d3";
  c.strokeStyle = "#f2b58e";
  rr2(c, 157, 1300, 1345, 108, 12);
  c.fill();
  c.stroke();
  c.fillStyle = "#b0390b";
  c.font = F(700, 27);
  wrap2(c, L("\u0110\u1ED1i v\u1EDBi c\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, vui l\xF2ng g\u1EEDi k\xE8m x\xE1c nh\u1EADn t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu: \u1EA3nh ch\u1EE5p m\xE0n h\xECnh tin nh\u1EAFn / email ho\u1EB7c h\u1EE3p \u0111\u1ED3ng."), 1300).slice(0, 2).forEach((l, i) => c.fillText(l, 180, 1343 + i * 36));
  c.fillStyle = "#222";
  c.font = F(700, 30);
  c.fillText(L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:"), 157, 1455);
  const bw = (label) => {
    c.font = F(700, 28);
    return Math.ceil(64 + c.measureText(label).width + 30);
  };
  const wAll = bw(L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng")), wSome = bw(L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn"));
  box(157, 1475, wAll, 52, L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng"), null, d.platforms === "all");
  box(157 + wAll + 14, 1475, wSome, 52, L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn"), null, d.platforms === "some");
  if (platLines.length) {
    c.fillStyle = OR_DK;
    c.font = F(600, 24);
    platLines.forEach((l, i) => c.fillText(l, 157, 1527 + 36 + i * 34));
  }
  c.translate(0, shiftP);
  c.fillStyle = "#222";
  c.font = F(700, 30);
  c.fillText(L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:"), 157, 1575);
  const wPerp = bw(L("V\u0129nh vi\u1EC5n")), wLim = bw(L("C\xF3 th\u1EDDi h\u1EA1n"));
  box(157, 1596, wPerp, 52, L("V\u0129nh vi\u1EC5n"), null, d.term === "perpetual");
  box(157 + wPerp + 14, 1596, wLim, 52, L("C\xF3 th\u1EDDi h\u1EA1n"), null, d.term === "limited");
  if (termLines.length) {
    c.fillStyle = OR_DK;
    c.font = F(600, 24);
    termLines.forEach((l, i) => c.fillText(l, 157, 1648 + 36 + i * 34));
  }
  c.translate(0, shiftT);
  card3(1736, 360, 3, L("Th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi"));
  const when2 = (d.sent_at ? new Date(d.sent_at) : /* @__PURE__ */ new Date()).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  [[L("Ng\u01B0\u1EDDi g\u1EEDi:"), d.signer_name], [L("Ch\u1EE9c v\u1EE5:"), d.signer_role], ["Email:", d.contact_email], [L("Ng\xE0y g\u1EEDi:"), when2]].forEach(([k, v], i) => {
    const y = 1850 + i * 58;
    c.fillStyle = "#222";
    c.font = F(700, 28);
    c.fillText(k, 131, y);
    c.fillStyle = OR_DK;
    c.font = F(700, 30);
    c.fillText(fit(c, v || "\u2014", 1130), 379, y - 6);
    c.strokeStyle = "#999";
    c.lineWidth = 1.5;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(379, y + 8);
    c.lineTo(1528, y + 8);
    c.stroke();
    c.setLineDash([]);
  });
  c.fillStyle = "#222";
  c.fillRect(92, 2121, 1475, 2);
  c.fillStyle = OR_DK;
  c.font = F(800, 30);
  c.fillText(L("L\u01B0u \xFD:"), 92, 2178);
  x = 92 + c.measureText(L("L\u01B0u \xFD: ")).width;
  c.fillStyle = "#111";
  c.font = F(700, 30);
  c.fillText(L("Thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh."), x, 2178);
  if (proofLines.length) {
    const k = OUT_W / MW, dy = 44 + S;
    c.font = F(600, 24);
    const sp = c.measureText(" ").width;
    proofLines.forEach((tokens, i) => {
      let cx = 92;
      const by = 2230 + i * 32;
      tokens.forEach((tk, ti) => {
        if (ti) cx += sp;
        c.font = F(600, 24);
        const tw = c.measureText(tk.t).width;
        c.fillStyle = tk.url ? "#1d4ed8" : "#444";
        c.fillText(tk.t, cx, by);
        if (tk.url) {
          c.fillRect(cx, by + 4, tw, 2);
          pdfLinks.push({ x: cx * k, y: (by - 24 + dy) * k, w: tw * k, h: 34 * k, url: tk.url });
        }
        cx += tw;
      });
    });
  }
  c.restore();
  c.save();
  c.translate(0, S + P);
  if (d.holder_name) {
    c.fillStyle = "#fff";
    c.strokeStyle = "#ececec";
    c.lineWidth = 2;
    rr2(c, 92, 2352, 1475, 190, 22);
    c.fill();
    c.stroke();
    c.fillStyle = "#111";
    c.font = F(800, 30);
    c.fillText(L("Ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn \u0111i\u1EC7n t\u1EED"), 130, 2402);
    c.fillStyle = OR_DK;
    c.font = F(700, 28);
    c.fillText(fit(c, d.holder_name + (d.holder_email ? "  \xB7  " + d.holder_email : ""), 540), 130, 2450);
    c.fillStyle = "#666";
    c.font = F(600, 22);
    c.fillText(L("B\u1EB1ng ch\u1EE9ng x\xE1c nh\u1EADn l\u01B0u tr\xEAn h\u1EC7 th\u1ED1ng VIEENT."), 130, 2492);
  }
  c.restore();
  if (audit) {
    const y0 = BASE_H + 10, bh = AUDIT_H - 40;
    c.fillStyle = "#fff";
    c.strokeStyle = "#cfd8e6";
    c.lineWidth = 2;
    rr2(c, 92, y0, 1475, bh, 22);
    c.fill();
    c.stroke();
    c.fillStyle = "#111";
    c.font = F(800, 34);
    c.textAlign = "left";
    c.fillText("VIEENT", 130, y0 + 62);
    c.fillStyle = "#1f3a68";
    c.font = F(600, 34);
    c.textAlign = "right";
    c.fillText("Audit trail", 1530, y0 + 62);
    c.textAlign = "left";
    c.fillStyle = "#ccc";
    c.fillRect(130, y0 + 84, 1400, 2);
    const slug = String(d.song_title || "ca-khuc").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40);
    const meta = [[L("Ti\xEAu \u0111\u1EC1"), L("[VIEENT] Khai b\xE1o b\u1EA3n quy\u1EC1n - {0}", d.song_title)], [L("T\xEAn file"), `Khai-bao-ban-quyen-${slug}.pdf`], [L("M\xE3 v\u0103n b\u1EA3n"), audit.form_hash], [L("\u0110\u1ECBnh d\u1EA1ng ng\xE0y"), "DD / MM / YYYY"], [L("Tr\u1EA1ng th\xE1i"), audit.unverified ? L("\u0110\xE3 k\xFD") : L("\u0110\xE3 k\xFD & x\xE1c minh")]];
    meta.forEach(([k, v], i) => {
      const y2 = y0 + 132 + i * 46;
      c.fillStyle = "#111";
      c.font = F(700, 25);
      c.fillText(k, 130, y2);
      if (k === L("Tr\u1EA1ng th\xE1i")) {
        c.fillStyle = "#8bb32d";
        c.beginPath();
        c.arc(497, y2 - 8, 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#222";
        c.font = F(500, 27);
        c.fillText(v, 515, y2);
      } else {
        c.fillStyle = "#222";
        c.font = F(500, 27);
        c.fillText(fit(c, v, 1030), 480, y2);
      }
    });
    const yh = y0 + 132 + meta.length * 46 + 8;
    c.fillStyle = "#ccc";
    c.fillRect(130, yh, 1400, 2);
    c.fillStyle = "#444";
    c.font = F(500, 36);
    c.fillText(L("L\u1ECBch s\u1EED v\u0103n b\u1EA3n (Document history)"), 130, yh + 64);
    const utc = (iso) => {
      const t = new Date(iso);
      const p = (n) => String(n).padStart(2, "0");
      return [`${p(t.getUTCDate())} / ${p(t.getUTCMonth() + 1)} / ${t.getUTCFullYear()}`, `${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())} UTC`];
    };
    const place = [audit.city, audit.region, audit.country].filter(Boolean).join(", ") || L("kh\xF4ng x\xE1c \u0111\u1ECBnh");
    const events = [];
    if (audit.viewed_at) events.push({ k: "view", label: L("\u0110\xC3 M\u1EDE"), at: audit.viewed_at, lines: [L("M\u1EDF form khai b\xE1o b\u1EA3n quy\u1EC1n"), `IP: ${audit.viewed_ip || "?"}`] });
    if (audit.sent_at) events.push({ k: "sent", label: L("\u0110\xC3 G\u1EECI M\xC3"), at: audit.sent_at, lines: [L("G\u1EEDi m\xE3 x\xE1c nh\u1EADn 6 s\u1ED1 t\u1EDBi {0}", audit.email), `IP: ${audit.sent_ip || "?"}`] });
    events.push({ k: "sign", label: L("\u0110\xC3 K\xDD"), at: audit.verified_at, lines: [audit.unverified ? L("K\xFD b\u1EDFi {0} ({1} \u2014 email do ng\u01B0\u1EDDi k\xFD t\u1EF1 nh\u1EADp, ch\u01B0a x\xE1c minh b\u1EB1ng m\xE3)", d.signer_name, audit.email) : L("X\xE1c nh\u1EADn m\xE3 & k\xFD b\u1EDFi {0} ({1})", d.signer_name, audit.email), L("IP: {0}  \xB7  V\u1ECB tr\xED g\u1EA7n \u0111\xFAng (theo IP): {1}", audit.ip, place), L("Thi\u1EBFt b\u1ECB: {0} \xB7 {1} \xB7 {2}", audit.device, audit.os, audit.browser), L("M\xFAi gi\u1EDD m\xE1y: {0}  \xB7  M\xE0n h\xECnh: {1}", audit.client?.tz || "?", audit.client?.screen || "?"), L("\u0110\xE3 \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn c\xE1c th\xF4ng tin tr\xEAn, ch\u1EC9 nh\u1EB1m x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.")] });
    let y = yh + 120;
    events.forEach((ev) => {
      const cx = 190, cy = y + 16;
      c.strokeStyle = "#555";
      c.fillStyle = "#555";
      c.lineWidth = 3;
      c.lineCap = "round";
      if (ev.k === "view") {
        c.beginPath();
        c.ellipse(cx, cy, 26, 15, 0, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(cx, cy, 7, 0, Math.PI * 2);
        c.stroke();
      } else if (ev.k === "sent") {
        c.beginPath();
        c.arc(cx, cy, 24, Math.PI * 0.15, Math.PI * 1.65);
        c.stroke();
        c.beginPath();
        c.moveTo(cx + 10, cy - 30);
        c.lineTo(cx + 22, cy - 18);
        c.lineTo(cx + 6, cy - 14);
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(cx - 28, cy + 10);
        c.bezierCurveTo(cx - 14, cy - 28, cx - 4, cy + 22, cx + 6, cy - 2);
        c.lineTo(cx + 26, cy - 16);
        c.stroke();
        c.beginPath();
        c.moveTo(cx - 30, cy + 22);
        c.lineTo(cx + 14, cy + 22);
        c.stroke();
      }
      c.fillStyle = "#555";
      c.font = F(600, 19);
      c.textAlign = "center";
      c.fillText(ev.label, cx, cy + 56);
      c.textAlign = "left";
      const [dt, tm] = utc(ev.at);
      c.fillStyle = "#111";
      c.font = F(800, 29);
      c.fillText(dt, 330, y + 22);
      c.fillStyle = "#333";
      c.font = F(500, 27);
      c.fillText(tm, 330, y + 62);
      c.fillStyle = "#222";
      c.font = F(500, 26);
      ev.lines.forEach((t, i) => c.fillText(fit(c, t, 900), 630, y + 22 + i * 38));
      y += Math.max(130, ev.lines.length * 38 + 50);
    });
  }
  canvas.pdfLinks = pdfLinks;
  return canvas;
}
async function buildRightsPdf(d, sigCanvas, family, audit) {
  setPdfShort(true);
  let canvas;
  try {
    canvas = await renderRightsCanvas(d, sigCanvas, family, audit);
  } finally {
    setPdfShort(false);
  }
  const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.9));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return jpegToPdf(bytes, canvas.width, canvas.height, canvas.pdfLinks || []);
}

// lib/releaseInfoDocs.js
var dmy = (iso) => iso ? iso.split("-").reverse().join("/") : "";
var dash = (v) => String(v || "").trim() ? String(v).trim() : "\u2014";
var when = (a) => [dmy(a.release_date), a.release_time].filter(Boolean).join(" ") || "\u2014";
var RT_NAME = { master: "Master", get performing() {
  return L("Bi\u1EC3u di\u1EC5n");
}, get publishing() {
  return L("T\xE1c gi\u1EA3");
} };
var rightsText = (r) => [Object.keys(r.owned || {}).length && L("s\u1EDF h\u1EEFu {0}", Object.keys(r.owned).map((k) => RT_NAME[k]).join("/")), Object.keys(r.licensed || {}).length && L("c\u1EA5p ph\xE9p {0}", Object.keys(r.licensed).map((k) => RT_NAME[k]).join("/")), r.platforms === "all" ? L("m\u1ECDi n\u1EC1n t\u1EA3ng") : r.platforms === "some" ? L("n\u1EC1n t\u1EA3ng: {0}", r.platforms_note || L("m\u1ED9t s\u1ED1")) : "", r.term === "perpetual" ? L("v\u0129nh vi\u1EC5n") : r.term === "limited" ? L("th\u1EDDi h\u1EA1n {0} \u2192 {1}", r.term_from || "?", r.term_to || "?") : "", r.proof && L("minh ch\u1EE9ng: {0}", r.proof)].filter(Boolean).join(", ");
function infoBlocks(a) {
  const kind = PROJECT_KINDS.find((k) => k.key === a.project_kind);
  const b = [
    { t: "title", text: L("TH\xD4NG TIN PH\xC1T H\xC0NH") },
    { t: "sub", text: `${dash(a.performer)} \u2014 ${dash(a.song_title)}` },
    { t: "h2", text: L("TH\xD4NG TIN CHUNG") },
    { t: "kv", k: L("T\xEAn s\u1EA3n ph\u1EA9m"), v: dash(a.song_title) },
    { t: "kv", k: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)"), v: dash(a.performer) },
    { t: "kv", k: L("Ng\xE0y ph\xE1t h\xE0nh"), v: a.release_date ? a.release_date.split("-").reverse().join("/") : "\u2014" },
    { t: "kv", k: L("Ng\u01B0\u1EDDi g\u1EEDi"), v: dash(a.sender_name) },
    { t: "kv", k: "Email", v: dash(a.contact_email) },
    { t: "kv", k: L("Vai tr\xF2 / ch\u1EE9c v\u1EE5"), v: dash(a.sender_role) },
    { t: "kv", k: L("Ng\xE0y g\u1EEDi"), v: a.sent_date || (/* @__PURE__ */ new Date()).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) },
    { t: "h1", text: L("01. X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG (COPYRIGHT DECLARATION & TERMS)") },
    { t: "p", text: L("B\u1EB1ng vi\u1EC7c \u0111i\u1EC1n v\xE0 g\u1EEDi B\u1EA3n Th\xF4ng Tin Ph\xE1t H\xE0nh n\xE0y, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 cam k\u1EBFt:") },
    { t: "h2", text: L("QUY\u1EC0N S\u1EDE H\u1EEEU & T\xCDNH S\xC1NG T\u1EA0O") },
    { t: "p", text: L("Cam k\u1EBFt t\xE1c ph\u1EA9m g\u1EEDi ph\xE1t h\xE0nh l\xE0 t\xE1c ph\u1EA9m nguy\xEAn b\u1EA3n, t\u1EF1 s\xE1ng t\u1EA1o, kh\xF4ng sao ch\xE9p/nh\xE1i l\u1EA1i v\xE0 tu\xE2n th\u1EE7 \u0111\xFAng Lu\u1EADt S\u1EDF h\u1EEFu tr\xED tu\u1EC7.") },
    { t: "p", text: L("\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%: \u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:") },
    { t: "bullet", text: L("Master Rights (Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)") },
    { t: "bullet", text: L("Performing Rights (Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)") },
    { t: "bullet", text: L("Publishing Rights (Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)") },
    { t: "h2", text: L("CAM K\u1EBET CH\u1ED0NG GIAN L\u1EACN & TR\xC1CH NHI\u1EC6M PH\xC1P L\xDD") },
    { t: "bullet", text: L("Nghi\xEAm c\u1EA5m m\u1ECDi h\xE0nh vi khai b\xE1o gi\u1EA3 m\u1EA1o, gian l\u1EADn ho\u1EB7c cung c\u1EA5p th\xF4ng tin/t\xE0i li\u1EC7u sai s\u1EF1 th\u1EADt.") },
    { t: "bullet", text: L("Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin: Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan.") },
    { t: "bullet", text: L("B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu \u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.") },
    { t: "p", text: L("(Khai b\xE1o chi ti\u1EBFt 03 nh\xF3m quy\u1EC1n \u0111\u01B0\u1EE3c th\u1EF1c hi\u1EC7n \u1EDF form Khai b\xE1o b\u1EA3n quy\u1EC1n ri\xEAng.)") },
    { t: "h1", text: L("02. QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N (DEADLINE SEEDING & RELEASE)") },
    { t: "bullet", text: L("D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng: tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.") },
    { t: "bullet", text: L("D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching): tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.") },
    { t: "bullet", text: L("D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh: g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.") },
    { t: "bullet", text: L("D\u1EF1 \xE1n G\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h): TikTok t\u1ED1i thi\u1EC3u 24h \xB7 Zing MP3 t\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2 \u2013 Th\u1EE9 5) \xB7 Meta (Facebook/Instagram) t\u1ED1i thi\u1EC3u 04 ng\xE0y.") },
    { t: "kv", k: L("Lo\u1EA1i d\u1EF1 \xE1n \u0111\xE3 ch\u1ECDn"), v: kind ? kind.label : "\u2014" },
    { t: "h1", text: L("03. TH\xD4NG TIN K\u1EF8 THU\u1EACT & H\u1ED2 S\u01A0 PH\xC1T H\xC0NH (METADATA & RELEASE ASSETS)") },
    { t: "h2", text: L("A. D\u1EEE LI\u1EC6U S\u1EA2N PH\u1EA8M (METADATA)") },
    { t: "kv", k: "   Label", v: dash(a.label) },
    { t: "kv", k: L("   Lo\u1EA1i h\xECnh"), v: dash(a.release_type) },
    ...(a.release_type === "EP" || a.release_type === "Album") && (a.tracks || []).some((t) => typeof t === "string" ? t : t?.title) ? [{ t: "kv", k: "   Tracklist", v: a.tracks.filter((t) => typeof t === "string" ? t : t?.title).map((t, i) => `${i + 1}. ${typeof t === "string" ? t : t.title}`).join(" \xB7 ") }] : [],
    { t: "kv", k: L("1. T\xEAn s\u1EA3n ph\u1EA9m"), v: dash(a.song_title) },
    { t: "kv", k: L("2. Th\u1EC3 lo\u1EA1i"), v: (a.genres || []).filter(Boolean).join(", ") || "\u2014" },
    { t: "kv", k: L("3. Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)"), v: dash(a.performer) },
    { t: "kv", k: L("   Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c (Featuring)"), v: dash(a.featuring) },
    ...a.ai_tagging && a.ai_tagging.level ? [{ t: "kv", k: "   AI Tagging", v: a.ai_tagging.level === "none" ? L("Kh\xF4ng d\xF9ng AI") : a.ai_tagging.level === "all" ? L("AI t\u1EA1o to\xE0n b\u1ED9") : [a.ai_tagging.parts?.song && L("Vi\u1EBFt b\xE0i h\xE1t (l\u1EDDi + nh\u1EA1c)") + (a.ai_tagging.credits?.song ? ` [${a.ai_tagging.credits.song}]` : ""), a.ai_tagging.parts?.beat && L("Beat (audio)") + (a.ai_tagging.credits?.beat ? ` [${a.ai_tagging.credits.beat}]` : ""), a.ai_tagging.parts?.vocal && L("Vocal (audio)") + (a.ai_tagging.credits?.vocal ? ` [${a.ai_tagging.credits.vocal}]` : "")].filter(Boolean).join(" \xB7 ") }] : [],
    { t: "kv", k: L("4. S\xE1ng t\xE1c"), v: dash(a.composer) },
    { t: "kv", k: L("   Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi"), v: dash(a.lyricist) },
    { t: "kv", k: "5. Producer", v: dash(a.producer) },
    { t: "kv", k: "6. Mixer", v: dash(a.mixer) },
    ...(a.release_type === "EP" || a.release_type === "Album") && (a.tracks || []).some((t) => typeof t === "string" ? t : t?.title) ? [] : [{ t: "kv", k: "7. Preview Time", v: [a.preview_time, ...a.preview_extra || []].filter((x) => String(x || "").trim()).map((x) => /^\d+$/.test(String(x)) ? x + L(" gi\xE2y") : x).join(" \xB7 ") || "\u2014" }],
    { t: "kv", k: L("8. Ng\xE0y ph\xE1t h\xE0nh demo TikTok"), v: a.tiktok_demo_date ? dmy(a.tiktok_demo_date) : "\u2014" },
    ...(a.demo_links || []).filter(Boolean).length ? [{ t: "kv", k: "   Link sound demo", v: a.demo_links.filter(Boolean).join("\n") }] : [],
    { t: "kv", k: L("10. Ng\xE0y gi\u1EDD ph\xE1t h\xE0nh"), v: when(a) }
  ];
  FILE_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${11 + i}. ${f.label}`, v: dash(a.files?.[f.key]) + ((f.key === "audio" || f.key === "artwork") && a.files?.[f.key] ? (f.key === "audio" ? a.audio_kind : a.artwork_kind) === "demo" ? " (DEMO)" : L(" (ch\xEDnh th\u1EE9c)") : "") }));
  const prof = (a.profiles || []).filter((r) => r && r.url).map((r) => `${PLATFORMS.find((x) => x.key === r.p)?.label || r.p}: ${r.url}`).join(" \xB7 ") || a.profile_links;
  b.push({ t: "kv", k: L("{0}. Link profile ngh\u1EC7 s\u0129", 11 + FILE_FIELDS.length), v: dash(prof) + (a.profile_returning ? L(" (\u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y)") : "") });
  (a.tracks || []).filter((t) => t && typeof t === "object" && (t.performer || t.featuring || t.preview_time || (t.preview_extra || []).length || t.rights_note || t.rights || t.composer || t.lyricist || t.producer || t.mixer || t.lyrics)).forEach((t, i) => {
    b.push({ t: "kv", k: `   Track ${(a.tracks || []).indexOf(t) + 1}: ${t.title}`, v: [t.performer && L("Ngh\u1EC7 s\u0129: {0}", t.performer), t.featuring && `Feat: ${t.featuring}`, (t.preview_time || (t.preview_extra || []).length) && `Preview: ${[t.preview_time, ...t.preview_extra || []].filter(Boolean).map((x) => /^\d+$/.test(String(x)) ? x + "s" : x).join(" \xB7 ")}`, t.composer && L("S\xE1ng t\xE1c: {0}", t.composer), t.lyricist && L("L\u1EDDi: {0}", t.lyricist), t.producer && `Producer: ${t.producer}`, t.mixer && `Mixer: ${t.mixer}`, t.rights && L("Quy\u1EC1n ri\xEAng: {0}", rightsText(t.rights)), t.rights_note && L("Ghi ch\xFA quy\u1EC1n: {0}", t.rights_note), t.lyrics && L("Lyrics (c\xF3)")].filter(Boolean).join(" \xB7 ") });
  });
  const lyUrl = /^https?:\/\/\S+$/i.test(String(a.lyrics || "").trim());
  b.push({ t: "kv", k: "9. Lyrics", v: a.lyrics ? lyUrl ? String(a.lyrics).trim() : L("(xem b\xEAn d\u01B0\u1EDBi)") : "\u2014" });
  if (a.note) b.push({ t: "kv", k: L("   Ghi ch\xFA c\u1EE7a \u0111\u1ED1i t\xE1c"), v: String(a.note).replace(/\s*\n\s*/g, " \xB7 ") });
  if (a.lyrics && !lyUrl) {
    b.push({ t: "gap" });
    String(a.lyrics).split(/\r?\n/).forEach((l) => b.push({ t: "p", text: l }));
    b.push({ t: "gap" });
  }
  if (a.deliver_only) {
    b.push({ t: "h2", text: L("B. CH\u1EC8 PH\xC1T H\xC0NH / ONLY DELIVER") });
    b.push({ t: "p", text: L("\u0110\u1ED1i t\xE1c ch\u1ECDn ch\u1EC9 ph\xE1t h\xE0nh: kh\xF4ng c\xF3 t\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0111\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung hay thi\u1EBFt k\u1EBF.") });
    if (a.project_kind === "urgent") {
      const pk = SUPPORT_PACKAGES.find((p) => p.key === a.support_package);
      b.push({ t: "h2", text: "C. " + L("\u0110\u1EC0 XU\u1EA4T G\xD3I H\u1ED6 TR\u1EE2 TRUY\u1EC0N TH\xD4NG") });
      b.push({ t: "kv", k: L("G\xF3i \u0111\u1EC1 xu\u1EA5t"), v: pk ? pk.label : "\u2014" });
    }
    b.push({ t: "gap" });
    b.push({ t: "p", text: L("Li\xEAn h\u1EC7: {0}", dash(a.contact_email)) });
    return b;
  }
  b.push({ t: "h2", text: L("B. T\u01AF LI\u1EC6U TRUY\u1EC0N TH\xD4NG (PROMO ASSETS)") });
  PROMO_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${i + 1}. ${f.label}`, v: dash(a.promo?.[f.key]) }));
  DIRECTION_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${i + 1}. ${f.label}`, v: dash(a.direction?.[f.key]) }));
  if (a.project_kind === "pitching") {
    b.push({ t: "h2", text: L("C. T\u01AF LI\u1EC6U THI\u1EBET K\u1EBE (DESIGN SPECS)") });
    DESIGN_FIELDS.forEach((f) => b.push({ t: "kv", k: f.label, v: dash(a.design?.[f.key]) }));
  }
  {
    const pk = SUPPORT_PACKAGES.find((p) => p.key === a.support_package);
    b.push({ t: "h2", text: (a.project_kind === "pitching" ? "D. " : "C. ") + L("\u0110\u1EC0 XU\u1EA4T G\xD3I H\u1ED6 TR\u1EE2 TRUY\u1EC0N TH\xD4NG") });
    b.push({ t: "kv", k: L("G\xF3i \u0111\u1EC1 xu\u1EA5t"), v: pk ? pk.label : "\u2014" });
  }
  b.push({ t: "gap" });
  b.push({ t: "p", text: L("Li\xEAn h\u1EC7: {0}", dash(a.contact_email)) });
  return b;
}

// lib/ReleaseInfoPaste.js
import { useMemo, useState } from "react";

// lib/pasteTemplate.js
var norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");
var ALIAS_SRC = {
  title: ["t\xEAn b\xE0i", "t\xEAn b\xE0i h\xE1t", "t\xEAn s\u1EA3n ph\u1EA9m", "b\xE0i h\xE1t", "song", "song title", "product title", "title", "track", "track title", "t\xEAn ca kh\xFAc", "ca kh\xFAc"],
  artist: ["main artist", "artist", "main", "ca s\u0129", "ca s\u1EF9", "ngh\u1EC7 s\u0129", "ngh\u1EC7 s\u0129 tr\xECnh b\xE0y", "ngh\u1EC7 s\u1EF9", "ng\u01B0\u1EDDi h\xE1t", "ng\u01B0\u1EDDi th\u1EC3 hi\u1EC7n", "th\u1EC3 hi\u1EC7n", "tr\xECnh b\xE0y", "performer", "singer", "vocal", "vocals", "primary artist", "lead artist", "casi", "nghe si"],
  featuring: ["feature", "featuring", "feature artist", "feat", "ft", "featured artist", "k\u1EBFt h\u1EE3p", "ca s\u0129 k\u1EBFt h\u1EE3p", "ngh\u1EC7 s\u0129 k\u1EBFt h\u1EE3p", "ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c"],
  composer: ["composer", "s\xE1ng t\xE1c", "nh\u1EA1c s\u0129", "nh\u1EA1c s\u1EF9", "t\xE1c gi\u1EA3", "t\xE1c gi\u1EA3 nh\u1EA1c", "nh\u1EA1c", "music", "music by", "written by", "songwriter", "author", "compose", "composed by", "so\u1EA1n nh\u1EA1c"],
  lyricist: ["lyricist", "lyrics by", "l\u1EDDi", "t\xE1c gi\u1EA3 l\u1EDDi", "ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi", "vi\u1EBFt l\u1EDDi", "writer", "lyrics writer", "l\u1EDDi vi\u1EC7t", "t\xE1c gi\u1EA3 l\u1EDDi b\xE0i h\xE1t"],
  lyrics: ["lyrics", "lyric", "l\u1EDDi b\xE0i h\xE1t", "l\u1EDDi nh\u1EA1c"],
  // a long / multi-line value = the lyrics text, a short name = the lyricist
  producer: ["producer", "produce", "produced by", "s\u1EA3n xu\u1EA5t", "nh\xE0 s\u1EA3n xu\u1EA5t", "h\xF2a \xE2m", "ho\xE0 \xE2m", "ph\u1ED1i kh\xED", "ph\u1ED1i", "arranger", "arranged by", "beat", "beatmaker", "beat maker", "h\xF2a \xE2m ph\u1ED1i kh\xED"],
  mixer: ["mixer", "mix", "mixed by", "mixing", "master", "mastering", "mix master", "mix & master", "mixing & mastering", "mix/master"],
  genre: ["genre", "th\u1EC3 lo\u1EA1i", "d\xF2ng nh\u1EA1c", "style"],
  release: ["ph\xE1t h\xE0nh", "release", "release date", "ng\xE0y ph\xE1t h\xE0nh", "ng\xE0y gi\u1EDD ph\xE1t h\xE0nh", "gi\u1EDD ph\xE1t h\xE0nh", "ra m\u1EAFt", "l\xEAn s\xF3ng", "release time", "ng\xE0y ra m\u1EAFt", "th\u1EDDi gian ph\xE1t h\xE0nh", "launch"],
  version: ["version", "phi\xEAn b\u1EA3n", "b\u1EA3n", "type", "lo\u1EA1i"],
  link_audio: ["audio", "link audio", "file audio", "link nh\u1EA1c", "nh\u1EA1c mp3", "link file", "link b\xE0i h\xE1t", "drive"],
  link_artwork: ["artwork", "link artwork", "cover", "\u1EA3nh b\xECa", "link \u1EA3nh", "link cover", "\u1EA3nh cover", "file h\xECnh", "file \u1EA3nh", "h\xECnh \u1EA3nh"],
  note_start: ["start time", "start", "b\u1EAFt \u0111\u1EA7u", "th\u1EDDi gian b\u1EAFt \u0111\u1EA7u", "b\u1EAFt \u0111\u1EA7u t\u1EEB", "\u0111o\u1EA1n 1", "\u0111o\u1EA1n m\u1ED9t", "\u0111o\u1EA1n \u0111\u1EA7u", "preview time"],
  note_part2: ["\u0111o\u1EA1n 2", "\u0111o\u1EA1n hai", "doan 2", "\u0111o\u1EA1n th\u1EE9 2", "part 2"],
  note_cut: ["best cut", "cut", "\u0111o\u1EA1n hay nh\u1EA5t", "\u0111o\u1EA1n hay", "highlight", "\u0111o\u1EA1n cao tr\xE0o", "cao tr\xE0o", "preview", "\u0111o\u1EA1n preview", "\u0111o\u1EA1n tr\xEDch"],
  note_demo: ["ng\xE0y ph\xE1t h\xE0nh demo tiktok", "ng\xE0y ph\xE1t h\xE0nh demo", "demo tiktok", "tiktok demo", "ng\xE0y demo tiktok"],
  note_design: ["file h\xECnh thi\u1EBFt k\u1EBF", "file thi\u1EBFt k\u1EBF", "h\xECnh thi\u1EBFt k\u1EBF", "design file", "file psd"],
  note_mv: ["file mv", "mv", "link mv", "file mv d\xF9ng l\xE0m clip truy\u1EC1n th\xF4ng"],
  album: ["album", "ep", "album/ep", "ep/album", "t\xEAn album", "album name", "t\xEAn ep", "thu\u1ED9c album", "thu\u1ED9c ep"],
  note: ["ghi ch\xFA", "note", "notes", "l\u01B0u \xFD", "ch\xFA th\xEDch", "m\xF4 t\u1EA3", "description"]
};
var ALIAS = {};
Object.entries(ALIAS_SRC).forEach(([k, arr]) => arr.forEach((a) => {
  ALIAS[norm(a)] = k;
}));
var cleanLabel = (s) => String(s ?? "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
function keysOf(label, userMap = {}) {
  const lab2 = cleanLabel(label);
  const whole = norm(lab2);
  if (userMap[whole]) return [userMap[whole]];
  if (ALIAS[whole]) return [ALIAS[whole]];
  const parts = lab2.split(/\s*(?:,|&|\+|\/|\bvà\b|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const ks = parts.map((p) => userMap[norm(p)] || ALIAS[norm(p)]);
  return ks.every(Boolean) ? ks : null;
}
var NUMBERED = /^\s*(\d{1,2})\s*[.)]\s*(.*)$/;
var LABELED = /^([^:：]{1,80}?)\s*[:：]\s*(.*)$/;
var isNumberedTemplate = (text) => (String(text || "").match(/^\s*\d{1,2}\s*[.)]\s*[^:：\n]{1,80}[:：]/gm) || []).length >= 3;
function splitNumbered(text) {
  const blocks = [];
  let cur2 = [], last = 0;
  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const m = raw.match(NUMBERED);
    if (m && LABELED.test(m[2])) {
      const n = +m[1];
      if (n <= last && cur2.length) {
        blocks.push(cur2);
        cur2 = [];
      }
      last = n;
    }
    cur2.push(raw);
  }
  if (cur2.some((l) => l.trim())) blocks.push(cur2);
  return blocks;
}
function tokenize(lines, { numbered = false, userMap = {} } = {}) {
  const entries = [], loose = [];
  let cur2 = null;
  for (const raw of lines) {
    const ln = String(raw ?? "").trim();
    if (!ln) {
      if (cur2 && (cur2.lyrics || cur2.extra.length)) cur2.extra.push("");
      continue;
    }
    let rest = ln, wasNum = false;
    const nm = ln.match(NUMBERED);
    if (nm && LABELED.test(nm[2])) {
      rest = nm[2];
      wasNum = true;
    }
    const lm = rest.match(LABELED);
    let start = false;
    if (lm) {
      const known = !!keysOf(lm[1], userMap);
      if (numbered) start = wasNum;
      else start = wasNum || known || !(cur2 && cur2.lyrics) && cleanLabel(lm[1]).length <= 40;
    }
    if (start) {
      const keys = keysOf(lm[1], userMap);
      cur2 = { label: cleanLabel(lm[1]), val: lm[2].trim(), extra: [], lyrics: !!keys && keys.includes("lyrics") };
      entries.push(cur2);
    } else if (cur2) cur2.extra.push(ln);
    else loose.push(ln);
  }
  entries.forEach((e) => {
    while (e.extra.length && !e.extra[e.extra.length - 1]) e.extra.pop();
  });
  return { entries, loose };
}
function parseRelease(raw, now = /* @__PURE__ */ new Date()) {
  let s = String(raw || ""), time = "", date = "";
  const tm = s.match(/(\d{1,2})\s*[:h]\s*(\d{2})\b/i);
  if (tm && +tm[1] < 24 && +tm[2] < 60) {
    time = `${tm[1].padStart(2, "0")}:${tm[2]}`;
    s = s.replace(tm[0], " ");
  } else {
    const th = s.match(/\b(\d{1,2})\s*h\b/i);
    if (th && +th[1] < 24) {
      time = `${th[1].padStart(2, "0")}:00`;
      s = s.replace(th[0], " ");
    }
  }
  const dm = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4}|\d{2})\b/);
  if (dm) {
    const y = dm[3].length === 2 ? "20" + dm[3] : dm[3];
    const mo = +dm[2], d = +dm[1];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) date = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  } else {
    const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) date = iso[0];
    else {
      const dd = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\b/);
      if (dd && +dd[2] >= 1 && +dd[2] <= 12 && +dd[1] >= 1 && +dd[1] <= 31) {
        let y = now.getFullYear();
        const cand = new Date(Date.UTC(y, +dd[2] - 1, +dd[1]));
        if (cand.getTime() < now.getTime() - 30 * 864e5) y += 1;
        date = `${y}-${String(+dd[2]).padStart(2, "0")}-${String(+dd[1]).padStart(2, "0")}`;
      }
    }
  }
  return { time, date, ok: !!(time || date) };
}
var firstLink = (v) => {
  const m = String(v || "").replace(/[​-‍⁠﻿]/g, "").match(/https?:\/\/\S+/i);
  return m ? m[0].replace(/[)>\]"'”’,.;]+$/, "") : "";
};
var lyricsOrWriter = (e) => {
  const text = [e.val, ...e.extra].join("\n").trim();
  if (!text) return { kind: "none" };
  if (!e.extra.length && !firstLink(text) && text.length <= 80) return { kind: "writer", text };
  return { kind: "lyrics", text };
};
var HEADING = /^(phát hành|release|thông tin|khai báo|submission|info|form)\b/i;

// lib/ReleaseInfoPaste.js
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var OR2 = "#E8590C";
var OR_DK2 = "#B34508";
var splitPlain = (text) => String(text || "").replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.split("\n"));
function parseInfoPaste(text, now = /* @__PURE__ */ new Date()) {
  const numbered = isNumberedTemplate(text);
  const blocks = (numbered ? splitNumbered(text) : splitPlain(text)).filter((b) => b.some((l) => l.trim()));
  const warnings = [], items = [], unknown = [];
  const patch = { files: {}, promo: {} };
  const notes = [];
  if (!blocks.length) return { patch, items, warnings, unknown, blocks: 0 };
  if (blocks.length > 1) warnings.push(L("C\xF3 nhi\u1EC1u h\u01A1n m\u1ED9t s\u1EA3n ph\u1EA9m trong v\u0103n b\u1EA3n \u2014 ch\u1EC9 \u0111\u1ECDc s\u1EA3n ph\u1EA9m \u0111\u1EA7u ti\xEAn (m\u1ED7i l\u1EA7n g\u1EEDi m\u1ED9t s\u1EA3n ph\u1EA9m)."));
  const tk = tokenize(blocks[0], { numbered });
  let curKey = "";
  const K2P = { title: "song_title", artist: "performer" };
  const add = (label, v) => items.push([label, v, curKey]);
  const loose = tk.loose.filter((x) => !HEADING.test(x));
  const hasTitle = tk.entries.some((e) => (keysOf(e.label) || []).includes("title"));
  if (!hasTitle && loose.length) {
    curKey = "song_title";
    patch.song_title = loose[0];
    add(L("T\xEAn s\u1EA3n ph\u1EA9m"), loose[0]);
  }
  for (const en of tk.entries) {
    const keys = keysOf(en.label);
    const val = en.val;
    if (!val && !en.extra.length) continue;
    if (!keys) {
      unknown.push(en.label);
      continue;
    }
    for (const k of keys) {
      curKey = K2P[k] || k;
      if (k === "title") {
        patch.song_title = val;
        add(L("T\xEAn s\u1EA3n ph\u1EA9m"), val);
      } else if (k === "artist") {
        patch.performer = val;
        add(L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y"), val);
      } else if (k === "featuring") {
        patch.featuring = val;
        add(L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c"), val);
      } else if (k === "composer") {
        patch.composer = val;
        add(L("S\xE1ng t\xE1c"), val);
      } else if (k === "producer") {
        patch.producer = val;
        add(L("Nh\xE0 s\u1EA3n xu\u1EA5t"), val);
      } else if (k === "mixer") {
        patch.mixer = val;
        add(L("Mixer"), val);
      } else if (k === "lyricist") {
        patch.lyricist = val;
        add(L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi"), val);
      } else if (k === "lyrics") {
        const lw = lyricsOrWriter(en);
        if (lw.kind === "writer") {
          patch.lyricist = lw.text;
          add(L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi"), lw.text);
        } else if (lw.kind === "lyrics") {
          patch.lyrics = lw.text;
          add(L("L\u1EDDi b\xE0i h\xE1t"), lw.text.split("\n").slice(0, 2).join(" / ") + (lw.text.includes("\n") ? " \u2026" : ""));
        }
      } else if (k === "genre") {
        const g = val.split(/\s*(?:,|;|\/|&)\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 2);
        if (g.length) {
          patch.genres = g;
          add(L("Th\u1EC3 lo\u1EA1i"), g.join(", "));
        }
      } else if (k === "release") {
        const r = parseRelease(val, now);
        if (!r.ok) warnings.push(`${L("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c ng\xE0y gi\u1EDD ph\xE1t h\xE0nh")}: "${val}"`);
        if (r.date) patch.release_date = r.date;
        if (r.time) patch.release_time = r.time;
        if (r.ok) add(L("Ng\xE0y gi\u1EDD ph\xE1t h\xE0nh"), [r.date && r.date.split("-").reverse().join("/"), r.time].filter(Boolean).join(" "));
      } else if (k === "note_start") {
        patch.preview_time = previewSeconds(val);
        add(L("Preview Time"), patch.preview_time);
      } else if (k === "note_part2") {
        patch.preview_extra = [previewSeconds(val)];
        add(L("Preview 2"), patch.preview_extra[0]);
      } else if (k === "note_demo") {
        const r = parseRelease(val, now);
        if (r.date) {
          patch.tiktok_demo_date = r.date;
          add(L("Ng\xE0y ph\xE1t h\xE0nh demo TikTok"), r.date.split("-").reverse().join("/"));
        } else warnings.push(`${L("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c ng\xE0y demo TikTok")}: "${val}"`);
      } else if (k === "link_audio" || k === "link_artwork" || k === "note_mv" || k === "note_design") {
        const fld = { link_audio: ["files", "audio", "File audio"], link_artwork: ["files", "artwork", "File h\xECnh"], note_mv: ["files", "mv", "File MV"], note_design: ["promo", "design_file", "File h\xECnh thi\u1EBFt k\u1EBF"] }[k];
        const u = firstLink(val);
        if (u) {
          patch[fld[0]][fld[1]] = u;
          add(fld[2], u);
        } else {
          notes.push(`${fld[2]}: ${val}`);
          add(fld[2], `${val} (${L("ch\u01B0a c\xF3 link \u2014 ghi v\xE0o Ghi ch\xFA")})`);
        }
      } else if (k === "note") {
        notes.push(val);
      }
    }
  }
  if (notes.length) patch.noteAdd = notes.join(" \xB7 ");
  return { patch, items, warnings, unknown: [...new Set(unknown)], blocks: blocks.length };
}
var META_KEYS = ["song_title", "composer", "performer", "producer", "mixer"];
function applyInfoPaste(o, patch, only) {
  const next = { ...o };
  for (const [k, v] of Object.entries(patch)) {
    if (only && !only.includes(k)) continue;
    if (k === "files" || k === "promo") {
      if (Object.keys(v).length) next[k] = { ...o[k] || {}, ...v };
    } else if (k === "genres") next.genres = [v[0] || "", v[1] || ""];
    else if (k === "noteAdd") {
      if (!String(o.note || "").includes(v)) next.note = o.note ? o.note + "\n" + v : v;
    } else next[k] = v;
  }
  return next;
}
function InfoPasteImport({ f, setF, extraApply, onlyKeys }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [done, setDone] = useState("");
  const res = useMemo(() => {
    const r = text.trim() ? parseInfoPaste(text) : null;
    if (r && onlyKeys) r.items = r.items.filter((it) => onlyKeys.includes(it[2]));
    return r;
  }, [text, onlyKeys]);
  const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR2}`, background: "#fff", color: OR_DK2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
  const hint = { fontSize: 12.5, color: "#666", lineHeight: 1.45 };
  function apply() {
    if (!res?.items.length) return;
    if (setF) setF((o) => applyInfoPaste(o, res.patch, onlyKeys));
    if (extraApply) extraApply(res.patch);
    setDone(`${res.items.length} ${L("m\u1EE5c \u0111\xE3 \u0111i\u1EC1n v\xE0o form \u2014 vui l\xF2ng ki\u1EC3m tra l\u1EA1i.")}`);
    setText("");
    setOpen(false);
  }
  return /* @__PURE__ */ jsxs2("div", { style: { border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "0 0 12px", background: "#fafafa" }, children: [
    /* @__PURE__ */ jsxs2("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
      /* @__PURE__ */ jsx2("b", { style: { fontSize: 13.5 }, children: L("\u0110\xE3 c\xF3 th\xF4ng tin d\u1EA1ng ch\u1EEF?") }),
      /* @__PURE__ */ jsx2("button", { type: "button", style: btn, onClick: () => {
        setOpen((v) => !v);
        setDone("");
      }, children: open ? L("\u0110\xF3ng") : L("\u{1F4CB} D\xE1n th\xF4ng tin \u0111\u1EC3 \u0111i\u1EC1n nhanh") }),
      done && /* @__PURE__ */ jsxs2("span", { style: { fontSize: 13, color: "#1a7a3a" }, children: [
        "\u2705 ",
        done
      ] })
    ] }),
    open && /* @__PURE__ */ jsxs2("div", { style: { marginTop: 8 }, children: [
      /* @__PURE__ */ jsx2("div", { style: hint, children: L("D\xE1n to\xE0n b\u1ED9 n\u1ED9i dung (vd: \u201C1. T\xEAn b\xE0i h\xE1t: \u2026 2. Th\u1EC3 lo\u1EA1i: \u2026 3. Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y: \u2026\u201D). H\u1EC7 th\u1ED1ng t\u1EF1 \u0111i\u1EC1n c\xE1c \xF4 nh\u1EADn ra \u0111\u01B0\u1EE3c; b\u1EA1n ki\u1EC3m tra l\u1EA1i tr\u01B0\u1EDBc khi g\u1EEDi.") }),
      /* @__PURE__ */ jsx2("textarea", { style: { width: "100%", boxSizing: "border-box", border: "1px solid #ddd", borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit", minHeight: 150, marginTop: 6 }, value: text, onChange: (e) => {
        setText(e.target.value);
        setDone("");
      }, placeholder: "1. T\xEAn b\xE0i h\xE1t: \u2026\n2. Th\u1EC3 lo\u1EA1i: \u2026\n3. Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y: \u2026\n4. S\xE1ng t\xE1c: \u2026\n10. Ng\xE0y gi\u1EDD ph\xE1t h\xE0nh: ng\xE0y 26/12 - 19h30\n11. File audio: https://\u2026" }),
      res && /* @__PURE__ */ jsxs2("div", { style: { marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }, children: [
        res.items.length === 0 ? /* @__PURE__ */ jsx2("div", { style: { color: "#9a5b00" }, children: L("Ch\u01B0a nh\u1EADn ra m\u1EE5c n\xE0o. M\u1ED7i d\xF2ng c\u1EA7n d\u1EA1ng \u201CNh\xE3n: n\u1ED9i dung\u201D.") }) : /* @__PURE__ */ jsx2("div", { style: { maxHeight: 190, overflowY: "auto", margin: "0 0 6px", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }, children: res.items.map(([l, v], i) => /* @__PURE__ */ jsxs2("div", { children: [
          /* @__PURE__ */ jsxs2("b", { children: [
            l,
            ":"
          ] }),
          " ",
          String(v).slice(0, 120)
        ] }, i)) }),
        res.unknown.length > 0 && /* @__PURE__ */ jsxs2("div", { style: { ...hint, color: "#9a5b00" }, children: [
          L("Kh\xF4ng nh\u1EADn ra, b\u1ECF qua"),
          ": ",
          res.unknown.join(", ")
        ] }),
        res.warnings.length > 0 && /* @__PURE__ */ jsx2("ul", { style: { margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }, children: res.warnings.map((w, i) => /* @__PURE__ */ jsx2("li", { children: w }, i)) }),
        /* @__PURE__ */ jsxs2("div", { style: { display: "flex", gap: 8 }, children: [
          /* @__PURE__ */ jsx2("button", { type: "button", disabled: !res.items.length, style: { ...btn, background: OR2, color: "#fff", border: "none" }, onClick: apply, children: L("\u0110i\u1EC1n v\xE0o form") }),
          /* @__PURE__ */ jsx2("button", { type: "button", style: btn, onClick: () => setText(""), children: L("Xo\xE1") })
        ] })
      ] })
    ] })
  ] });
}

// lib/EntryFork.js
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var OR3 = "#E8590C";
var OR_DK3 = "#B34508";
var KEY2 = "vieent_entry_carry_v1";
function getCarry() {
  try {
    const j = JSON.parse(sessionStorage.getItem(KEY2) || "null");
    return j && typeof j === "object" ? j : null;
  } catch {
    return null;
  }
}
function setCarry(c) {
  try {
    sessionStorage.setItem(KEY2, JSON.stringify({ label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" }));
  } catch {
  }
}
function ForkCards({ value, onPick }) {
  const cards = [
    ["new", L("S\u1EA3n ph\u1EA9m m\u1EDBi"), L("Single / EP / Album ph\xE1t h\xE0nh l\u1EA7n \u0111\u1EA7u \u2014 khai b\xE1o b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh.")],
    ["phai_sinh", L("B\u1EA3n ph\xE1i sinh"), L("Lofi, Remix, Speed up\u2026 c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh (c\xF3 th\u1EC3 g\u1EEDi nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc).")]
  ];
  return /* @__PURE__ */ jsx3("div", { role: "radiogroup", "aria-label": L("B\u1EA1n g\u1EEDi g\xEC?"), style: { display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }, children: cards.map(([k, title, sub]) => {
    const on = value === k;
    return /* @__PURE__ */ jsxs3("button", { type: "button", role: "radio", "aria-checked": on, onClick: () => onPick(k), style: { flex: "1 1 260px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 16px", borderRadius: 16, background: on ? "#fff3ea" : "#fff", border: `2px solid ${on ? OR3 : "#ddd"}`, boxShadow: on ? "0 2px 10px rgba(232,89,12,.18)" : "none" }, children: [
      /* @__PURE__ */ jsxs3("div", { style: { fontSize: 18, fontWeight: 800, color: on ? OR_DK3 : "#222" }, children: [
        on ? "\u25CF " : "\u25CB ",
        title
      ] }),
      /* @__PURE__ */ jsx3("div", { style: { fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }, children: sub })
    ] }, k);
  }) });
}

// lib/ReleaseInfoSections.js
import { useState as useState2, useRef, useEffect } from "react";

// lib/driveResumable.js
var CH = 8 * 1024 * 1024;
var MAX_FAILS = 8;
var sleep = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  if (signal) signal.addEventListener("abort", () => {
    clearTimeout(t);
    rej(Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" }));
  }, { once: true });
});
var waitOnline = (signal) => new Promise((res, rej) => {
  if (typeof navigator === "undefined" || navigator.onLine !== false) return res();
  const on = () => {
    window.removeEventListener("online", on);
    res();
  };
  window.addEventListener("online", on);
  if (signal) signal.addEventListener("abort", () => {
    window.removeEventListener("online", on);
    rej(Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" }));
  }, { once: true });
});
var rangeEnd = (res) => {
  const m = String(res.headers.get("Range") || "").match(/bytes=0-(\d+)/);
  return m ? Number(m[1]) : null;
};
var jsonId = async (res) => {
  try {
    return (await res.json()).id || null;
  } catch {
    return null;
  }
};
async function sessionStatus(uploadUrl, size, signal) {
  try {
    const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes */${size}` }, signal });
    if (res.status === 200 || res.status === 201) return { done: true, id: await jsonId(res) };
    if (res.status === 308) {
      const e = rangeEnd(res);
      return { done: false, next: e == null ? 0 : e + 1, known: true };
    }
    if (res.status === 404 || res.status === 410) return { expired: true };
    return null;
  } catch (e) {
    if (e.name === "AbortError") throw e;
    return null;
  }
}
async function cancelSession(uploadUrl) {
  try {
    await fetch(uploadUrl, { method: "DELETE", keepalive: true });
  } catch {
  }
}
async function resumableUpload({ file, uploadUrl, startAt = 0, signal, onProgress }) {
  const size = file.size;
  let start = startAt, id = null, fails = 0, firstTry = startAt === 0;
  const fail = (code, msg, extra = {}) => Object.assign(new Error(msg), { code, ...extra });
  while (start < size) {
    if (signal?.aborted) throw Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" });
    const end = Math.min(start + CH, size);
    try {
      const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes ${start}-${end - 1}/${size}` }, body: file.slice(start, end), signal });
      if (res.status === 200 || res.status === 201) {
        id = await jsonId(res);
        start = size;
        fails = 0;
      } else if (res.status === 308) {
        const e = rangeEnd(res);
        const next = e == null ? end : e + 1;
        if (next > start) fails = 0;
        start = Math.min(next, size);
      } else if (res.status === 404 || res.status === 410) throw fail("expired", "Phi\xEAn t\u1EA3i l\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n.");
      else throw fail("failed", `Google tr\u1EA3 l\u1ED7i HTTP ${res.status}`);
      firstTry = false;
      onProgress?.(Math.min(1, start / size));
    } catch (err) {
      if (err.name === "AbortError" || err.code === "expired") throw err;
      fails += 1;
      if (fails >= MAX_FAILS) throw fail(firstTry && err instanceof TypeError ? "cors" : "failed", err.message || "M\u1EA5t k\u1EBFt n\u1ED1i", { maybeDone: size - start <= CH });
      await waitOnline(signal);
      await sleep(Math.min(1e3 * 2 ** (fails - 1), 15e3), signal);
      const st = await sessionStatus(uploadUrl, size, signal);
      if (st?.expired) throw fail("expired", "Phi\xEAn t\u1EA3i l\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n.");
      if (st?.done) {
        id = st.id;
        start = size;
        onProgress?.(1);
      } else if (st && st.next != null) {
        start = Math.min(st.next, size);
        onProgress?.(start / size);
      } else if (firstTry && fails >= 3 && err instanceof TypeError) throw fail("cors", "Tr\xECnh duy\u1EC7t kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive.");
    }
  }
  return { id };
}

// lib/ReleaseInfoSections.js
import { Fragment as Fragment2, jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
var OR4 = "#f26a0f";
var OR_DK4 = "#c2410c";
var BORDER = "#f5d9c3";
var card = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
var inp = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 15, background: "#fff", color: "#111", fontFamily: "inherit" };
var lab = { display: "block", fontWeight: 700, fontSize: 14, margin: "14px 0 5px", color: "#222" };
var hintS = { fontWeight: 400, color: "#777", fontSize: 12.5 };
var optBox = (on) => ({ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", background: "#fff", border: `1px solid ${on ? OR4 : BORDER}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 15, marginBottom: 8 });
function isPastLocal(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return false;
  const n = /* @__PURE__ */ new Date();
  const t = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  return String(iso) < t;
}
function Num({ n, title, sub, id }) {
  return /* @__PURE__ */ jsxs4("div", { id, style: { marginBottom: 6 }, children: [
    /* @__PURE__ */ jsxs4("div", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [
      /* @__PURE__ */ jsx4("span", { style: { width: 40, height: 40, borderRadius: 20, background: "#fdeadd", color: OR_DK4, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }, children: n }),
      /* @__PURE__ */ jsx4("h2", { style: { margin: 0, fontSize: 21 }, children: title })
    ] }),
    sub && /* @__PURE__ */ jsx4("div", { style: { ...hintS, margin: "6px 0 0 52px" }, children: sub })
  ] });
}
function Field({ label, hint, children }) {
  return /* @__PURE__ */ jsxs4("div", { children: [
    /* @__PURE__ */ jsxs4("label", { style: lab, children: [
      label,
      " ",
      hint && /* @__PURE__ */ jsx4("span", { style: hintS, children: hint })
    ] }),
    children
  ] });
}
var dlBtn = { display: "block", padding: "12px 14px", borderRadius: 12, border: `1px solid ${OR4}`, background: "#fff", color: OR_DK4, fontWeight: 800, textDecoration: "none", fontSize: 15 };
var mb = (n) => (n / 1048576).toFixed(1) + " MB";
var post = async (path, body) => {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ? LE(j.error) : `HTTP ${r.status}`);
  return j;
};
var gate = { n: 0, q: [] };
var acquire = () => new Promise((res) => {
  const go = () => {
    gate.n++;
    res();
  };
  if (gate.n < 2) go();
  else gate.q.push(go);
});
var release = () => {
  gate.n--;
  const nx = gate.q.shift();
  if (nx) nx();
};
var SESS_DAYS = 6;
var sessKey = (who, field, f) => `ri-up:${who}:${field}:${f.name}:${f.size}:${f.lastModified}`;
var lsGet = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "null");
    return v && Date.now() - v.at < SESS_DAYS * 864e5 ? v : null;
  } catch {
    return null;
  }
};
var lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
  }
};
var lsDel = (k) => {
  try {
    localStorage.removeItem(k);
  } catch {
  }
};
function FileSlot({ token, inboxKey, field, label, hint, value, onChange, inlineExtra = null, accept = "", noLink = false, domId = "" }) {
  const [busy, setBusy] = useState2(false);
  const [pct, setPct] = useState2(0);
  const [note, setNote] = useState2("");
  const [info, setInfo] = useState2("");
  const isArt = field === "files.artwork";
  const [thumb, setThumb] = useState2("");
  const [thumbBad, setThumbBad] = useState2(false);
  useEffect(() => () => {
    if (thumb) URL.revokeObjectURL(thumb);
  }, [thumb]);
  useEffect(() => {
    setThumbBad(false);
  }, [value]);
  const remoteThumb = isArt && !thumb && token && /^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value || "")) && !thumbBad ? `/api/release-info/thumb?token=${encodeURIComponent(token)}&v=${encodeURIComponent(String(value).slice(-40))}` : "";
  const shown = thumb || remoteThumb;
  const ctl = useRef(null);
  useEffect(() => {
    if (!busy) return;
    const warn2 = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn2);
    return () => window.removeEventListener("beforeunload", warn2);
  }, [busy]);
  useEffect(() => () => {
    ctl.current?.abort();
  }, []);
  function cancel() {
    ctl.current?.abort();
  }
  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    const ac = new AbortController();
    ctl.current = ac;
    setBusy(true);
    setPct(0);
    setNote("");
    setInfo(L("\u0110ang ch\u1EDD t\u1EDBi l\u01B0\u1EE3t\u2026"));
    const api = token ? "/api/release-info/upload" : "/api/release-info/inbox";
    const who = token ? { token } : { inboxKey };
    if (isArt && /^image\//.test(file.type || "") && file.size < 60 * 1048576) setThumb(URL.createObjectURL(file));
    else if (isArt) setThumb("");
    const key = sessKey(token ? token.slice(-24) : inboxKey, field, file);
    let held = false, sess = null;
    try {
      await acquire();
      held = true;
      if (ac.signal.aborted) throw Object.assign(new Error(L("\u0110\xE3 hu\u1EF7")), { name: "AbortError" });
      let startAt = 0, fileId = null, done = false;
      sess = lsGet(key);
      if (sess) {
        const st = await sessionStatus(sess.uploadUrl, file.size, ac.signal);
        if (st?.done) {
          fileId = st.id;
          done = true;
        } else if (st && !st.expired && st.next != null) startAt = st.next;
        else if (!st || st.expired) {
          if (st?.expired) {
            sess = null;
            lsDel(key);
          } else startAt = 0;
        }
      }
      if (!sess) {
        const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
        sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
        lsSet(key, sess);
        startAt = 0;
      }
      const onProgress = (r) => {
        setPct(Math.round(r * 100));
        setInfo(`${mb(r * file.size)} / ${mb(file.size)}`);
      };
      if (startAt > 0) {
        setNote(L("Ti\u1EBFp t\u1EE5c t\u1EEB {0}\u2026", mb(startAt)));
        onProgress(startAt / file.size);
      }
      if (!done) {
        try {
          const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt, signal: ac.signal, onProgress });
          fileId = r.id;
        } catch (err) {
          if (err.code === "expired") {
            lsDel(key);
            const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
            sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
            lsSet(key, sess);
            const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt: 0, signal: ac.signal, onProgress });
            fileId = r.id;
          } else if (err.maybeDone) {
            fileId = null;
          } else throw err;
        }
      }
      setInfo(L("\u0110ang x\xE1c nh\u1EADn\u2026"));
      const fin = await post(api, { ...who, action: "finalize", field, name: sess.name, size: file.size, fileId });
      lsDel(key);
      onChange(fin.file.url);
      setNote(L("\u2713 \u0110\xE3 t\u1EA3i l\xEAn: {0} ({1})", file.name, mb(file.size)));
    } catch (err) {
      if (err.name === "AbortError") {
        if (sess?.uploadUrl) cancelSession(sess.uploadUrl);
        lsDel(key);
        setNote(L("\u0110\xE3 hu\u1EF7 t\u1EA3i l\xEAn."));
      } else if (err.code === "cors") {
        setNote(L("\u26A0\uFE0F Tr\xECnh duy\u1EC7t/m\u1EA1ng n\xE0y kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive. H\xE3y th\u1EED m\u1EA1ng kh\xE1c ho\u1EB7c d\xE1n link (Drive/WeTransfer) v\xE0o \xF4 b\xEAn tr\xEAn."));
      } else {
        setNote("\u26A0\uFE0F " + (err.message || L("Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c")) + L(" \u2014 b\u1EA5m T\u1EA3i l\xEAn v\xE0 ch\u1ECDn l\u1EA1i \u0110\xDANG file n\xE0y \u0111\u1EC3 ti\u1EBFp t\u1EE5c t\u1EEB ch\u1ED7 \u0111\xE3 g\u1EEDi, ho\u1EB7c d\xE1n link thay th\u1EBF."));
      }
    }
    if (held) release();
    setBusy(false);
    setInfo("");
  }
  return /* @__PURE__ */ jsxs4(Field, { label, hint: hint ? `(${hint})` : "", children: [
    /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
      !noLink && /* @__PURE__ */ jsxs4("div", { className: "fs-wrap", style: { position: "relative", flex: "1 1 220px", display: "flex", flexDirection: "column", minWidth: 0 }, children: [
        inlineExtra && /* @__PURE__ */ jsx4("style", { children: `@media (max-width: 560px) { .fs-sw { position: static !important; transform: none !important; align-self: flex-start; margin: 0 0 6px !important; } .fs-wrap .fs-in { padding-right: 12px !important; } }` }),
        inlineExtra && /* @__PURE__ */ jsx4("div", { className: "fs-sw", style: { position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", zIndex: 1 }, children: inlineExtra }),
        /* @__PURE__ */ jsx4("input", { id: domId || "fld-" + field, className: "fs-in", style: { ...inp, width: "100%", paddingRight: inlineExtra ? 142 : 12 }, placeholder: L("Th\xEAm link ho\u1EB7c b\u1EA5m T\u1EA3i l\xEAn / Add a link or press Upload"), value: value || "", onChange: (e) => onChange(e.target.value) })
      ] }),
      (token || inboxKey) && (busy ? /* @__PURE__ */ jsxs4("button", { type: "button", onClick: cancel, style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: "1px solid #c33", color: "#a01818", fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" }, children: [
        L("\u2715 Hu\u1EF7 ("),
        pct,
        "%)"
      ] }) : /* @__PURE__ */ jsxs4("label", { style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: `1px solid ${OR4}`, color: OR_DK4, fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" }, children: [
        L("\u2B06 T\u1EA3i l\xEAn"),
        /* @__PURE__ */ jsx4("input", { type: "file", accept: accept || void 0, style: { display: "none" }, onChange: pick })
      ] }))
    ] }),
    isArt && shown && /* @__PURE__ */ jsx4("img", { src: shown, alt: "Artwork", onError: () => {
      if (!thumb) setThumbBad(true);
    }, style: { display: "block", width: 120, height: 120, objectFit: "cover", borderRadius: 14, border: "1px solid #ddd", marginTop: 8, background: "#f4f4f4" } }),
    busy && /* @__PURE__ */ jsx4("div", { style: { height: 6, background: "#eee", borderRadius: 3, marginTop: 6 }, children: /* @__PURE__ */ jsx4("div", { style: { width: pct + "%", height: 6, background: OR4, borderRadius: 3 } }) }),
    busy && /* @__PURE__ */ jsxs4("div", { style: { ...hintS, marginTop: 4 }, children: [
      info,
      " ",
      L("\xB7 \u0110\u1EEBng \u0111\xF3ng trang cho t\u1EDBi khi xong. M\u1EA5t m\u1EA1ng th\xEC t\u1EF1 th\u1EED l\u1EA1i.")
    ] }),
    note && /* @__PURE__ */ jsx4("div", { style: { ...hintS, marginTop: 4, color: note.startsWith("\u26A0\uFE0F") ? "#a01818" : "#17652f" }, children: note }),
    /^(files|promo|design)\./.test(field) && /^https?:\/\/\S+$/i.test(String(value || "").trim()) && !note.startsWith("\u2713") && !busy && (/^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value).trim()) ? /* @__PURE__ */ jsx4("div", { style: { ...hintS, marginTop: 4 }, children: L('\u2139\uFE0F Nh\u1EDB m\u1EDF quy\u1EC1n "Anyone with the link" \u0111\u1EC3 VIEENT sao ch\xE9p \u0111\u01B0\u1EE3c. N\u1EBFu ch\u01B0a m\u1EDF, VIEENT s\u1EBD li\xEAn h\u1EC7 l\u1EA1i \u2014 b\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.') }) : /* @__PURE__ */ jsx4("div", { style: { ...hintS, marginTop: 4 }, children: L("\u2139\uFE0F Link ngo\xE0i Google Drive: VIEENT c\xF3 th\u1EC3 ph\u1EA3i t\u1EA3i tay. N\u1EBFu \u0111\u01B0\u1EE3c, h\xE3y d\xF9ng n\xFAt T\u1EA3i l\xEAn ho\u1EB7c link Google Drive (Anyone with the link). B\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.") }))
  ] });
}
var PL_LOGO = { spotify: "/brand/platform-icons/pf-spotify.png", apple: "/brand/platform-icons/pf-apple.png", zing: "/brand/platform-icons/pf-zing.png", nct: "/brand/platform-icons/pf-nct.png", tiktok: "/brand/platform-icons/pf-tiktok.png", facebook: "/brand/platform-icons/pf-facebook.png", instagram: "/brand/platform-icons/pf-instagram.png", youtube: "/brand/platform-icons/pf-youtube.png" };
var PlatformBadge = ({ k, size = 34 }) => {
  const name = PLATFORMS.find((x) => x.key === k)?.label || k;
  return /* @__PURE__ */ jsx4("img", { src: PL_LOGO[k] || "", alt: name, title: name, width: size, height: size, style: { flex: "none", width: size, height: size, objectFit: "contain", borderRadius: size * 0.22, display: "block" } });
};
function ProfilePicker({ f, set }) {
  const rows = Array.isArray(f.profiles) ? f.profiles : [];
  const upd = (i, url) => set("profiles", rows.map((r, x) => x === i ? { ...r, url } : r));
  const add = (p) => set("profiles", [...rows, { p, url: "" }].slice(0, 16));
  const del = (i) => set("profiles", rows.filter((_, x) => x !== i));
  const miss = (k) => !f.profile_returning && !rows.some((r) => r.p === k && String(r.url || "").trim());
  return /* @__PURE__ */ jsxs4(Field, { label: L("Link profile ngh\u1EC7 s\u0129 tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1"), hint: L("(n\u1EBFu l\u1EA7n \u0111\u1EA7u ph\xE1t h\xE0nh v\u1EDBi VIEENT \u2014 b\u1EAFt bu\u1ED9c Spotify v\xE0 Apple Music)"), children: [
    /* @__PURE__ */ jsx4("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", margin: "2px 0 10px" }, children: PLATFORMS.map((x) => /* @__PURE__ */ jsx4("button", { type: "button", onClick: () => add(x.key), title: L("Th\xEAm {0}", x.label), "aria-label": L("Th\xEAm {0}", x.label), style: { border: "1px dashed #bbb", background: "#fff", borderRadius: 22, padding: 3, cursor: "pointer", minHeight: 0 }, children: /* @__PURE__ */ jsx4(PlatformBadge, { k: x.key }) }, x.key)) }),
    rows.map((r, i) => /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 }, children: [
      /* @__PURE__ */ jsx4(PlatformBadge, { k: r.p }),
      /* @__PURE__ */ jsx4("input", { id: `fld-profile-${r.p}-${rows.slice(0, i).filter((x) => x.p === r.p).length}`, style: { ...inp, flex: "1 1 auto", width: "auto", borderColor: REQUIRED_PLATFORMS.includes(r.p) && miss(r.p) ? "#e8a0a0" : "#ddd" }, placeholder: `Link ${PLATFORMS.find((x) => x.key === r.p)?.label || ""}${REQUIRED_PLATFORMS.includes(r.p) && !f.profile_returning ? " *" : ""}`, value: r.url || "", onChange: (e) => upd(i, e.target.value), inputMode: "url" }),
      /* @__PURE__ */ jsx4("button", { type: "button", onClick: () => del(i), "aria-label": L("Xo\xE1 d\xF2ng"), style: { flex: "0 0 auto", width: 40, height: 40, borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", color: "#a01818", fontWeight: 800 }, children: "\u2715" })
    ] }, i)),
    !f.profile_returning && REQUIRED_PLATFORMS.filter((k) => !rows.some((r) => r.p === k)).map((k) => /* @__PURE__ */ jsxs4("div", { style: { ...hintS, marginTop: 6, color: "#a01818" }, children: [
      L("Thi\u1EBFu"),
      " ",
      PLATFORMS.find((x) => x.key === k).label,
      " ",
      L("\u2014 b\u1EA5m bi\u1EC3u t\u01B0\u1EE3ng \u1EDF tr\xEAn \u0111\u1EC3 th\xEAm.")
    ] }, k)),
    /* @__PURE__ */ jsxs4("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", marginTop: 10, cursor: "pointer", fontSize: 14, fontWeight: 600 }, children: [
      /* @__PURE__ */ jsx4("input", { type: "checkbox", checked: !!f.profile_returning, onChange: (e) => set("profile_returning", e.target.checked), style: { width: 20, height: 20, accentColor: OR4, flex: "none", marginTop: 1 } }),
      /* @__PURE__ */ jsx4("span", { children: L("Ngh\u1EC7 s\u0129 \u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y \u2014 kh\xF4ng b\u1EAFt bu\u1ED9c \u0111i\u1EC1n l\u1EA1i (v\u1EABn c\xF3 th\u1EC3 th\xEAm / \u0111\u1ED5i link).") })
    ] })
  ] });
}
var EMPTY = { ai_tagging: null, note: "", sender_name: "", sender_role: "", audio_kind: "final", artwork_kind: "final", song_title: "", performer: "", composer: "", producer: "", mixer: "", lyricist: "", genres: ["", ""], featuring: "", profiles: [{ p: "spotify", url: "" }, { p: "apple", url: "" }], profile_returning: false, project_kind: "", release_date: "", release_time: "", preview_time: "", preview_extra: [], tiktok_demo_date: "", demo_links: [], lyrics: "", profile_links: "", files: {}, promo: {}, design: {}, direction: {}, contact_email: "", label: "", release_type: "", tracks: [{ title: "" }, { title: "" }], deliver_only: false, late_ack: false, support_package: "" };
var INFO_MOBILE_CSS = `
  html, body { overflow-x: hidden; }
  .rf-shell, .rf-shell * { box-sizing: border-box; min-width: 0; }
  .rf-shell { overflow-wrap: anywhere; -webkit-text-size-adjust: 100%; }
  .rf-shell input, .rf-shell textarea, .rf-shell select, .rf-shell button { max-width: 100%; font-size: 16px; }
  @media (max-width: 560px) {
    .rf-shell { padding: 12px 10px 40px !important; }
    .rf-shell h1 { font-size: 25px !important; line-height: 1.2 !important; }
    .rf-shell h2 { font-size: 18px !important; }
    .rf-shell div[style*="border-radius: 24px"] { padding: 16px 14px 18px !important; border-radius: 18px !important; }
    .rf-shell div[style*="flex: 1 1 200px"], .rf-shell div[style*="flex: 1 1 160px"], .rf-shell select { flex: 1 1 100% !important; }
    .rf-shell input[type="date"], .rf-shell input[type="time"] { min-height: 44px; }
    .rf-shell button, .rf-shell label[style*="cursor"] { min-height: 44px; }
    .rf-shell a[style*="border: 1px solid"] { padding: 14px !important; }
  }
`;
async function makeInfoDocs(token, answers) {
  try {
    const pdf = await buildInfoPdf(infoBlocks(answers));
    const pdfUrl = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
    let bin = "";
    for (let i = 0; i < pdf.length; i += 32768) bin += String.fromCharCode.apply(null, pdf.subarray(i, i + 32768));
    let res = null;
    try {
      res = await post("/api/release-info/docs", { token, pdfBase64: btoa(bin) });
    } catch (e) {
      res = { ok: false, errors: { all: e.message } };
    }
    return { status: "ready", pdfUrl, docs: res.docs || null, msg: res.ok ? "" : L("Ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c \u0111\u1EE7 file v\xE0o Drive (") + Object.values(res.errors || {}).join("; ") + L("). B\u1EA1n v\u1EABn t\u1EA3i \u0111\u01B0\u1EE3c file b\xEAn d\u01B0\u1EDBi.") };
  } catch (e) {
    return { status: "ready", pdfUrl: "", docs: null, msg: LE("Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c PDF: ") + (e.message || e) };
  }
}
function InfoDocsPanel({ token, out }) {
  return /* @__PURE__ */ jsxs4("div", { style: { ...card, padding: "18px 20px", textAlign: "left" }, children: [
    /* @__PURE__ */ jsx4("b", { children: L("T\xE0i li\u1EC7u ph\xE1t h\xE0nh") }),
    out.status === "working" && /* @__PURE__ */ jsx4("p", { style: { margin: "10px 0 0" }, children: L("\u0110ang t\u1EA1o PDF v\xE0 file Word, v\xE0 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m\u2026") }),
    out.status === "ready" && /* @__PURE__ */ jsxs4("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }, children: [
      out.pdfUrl && /* @__PURE__ */ jsx4("a", { href: out.pdfUrl, download: "thong-tin-phat-hanh.pdf", style: dlBtn, children: L("\u2B07 T\u1EA3i PDF \u2014 Th\xF4ng tin ph\xE1t h\xE0nh") }),
      /* @__PURE__ */ jsx4("a", { href: `/api/release-info/docs?token=${encodeURIComponent(token)}&kind=info`, style: dlBtn, children: L("\u2B07 T\u1EA3i file Word \u2014 Th\xF4ng tin ph\xE1t h\xE0nh (.docx)") }),
      /* @__PURE__ */ jsx4("a", { href: `/api/release-info/docs?token=${encodeURIComponent(token)}&kind=metadata`, style: dlBtn, children: L("\u2B07 T\u1EA3i file Word \u2014 Metadata (Lyrics) (.docx)") }),
      out.docs && !out.msg && /* @__PURE__ */ jsx4("div", { style: hintS, children: L("\u2713 \u0110\xE3 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (Data).") }),
      out.msg && /* @__PURE__ */ jsx4("div", { style: { ...hintS, color: "#a01818" }, children: out.msg })
    ] })
  ] });
}
function prefillInfo(j) {
  const a = j.saved?.answers || {};
  const g = Array.isArray(a.genres) ? [...a.genres, "", ""].slice(0, 2) : ["", ""];
  return {
    ...EMPTY,
    ...a,
    tracks: Array.isArray(a.tracks) && a.tracks.length ? a.tracks.map((t) => typeof t === "string" ? { title: t } : t) : [{ title: "" }, { title: "" }],
    genres: g,
    profiles: Array.isArray(a.profiles) && a.profiles.length ? a.profiles : EMPTY.profiles,
    files: a.files || {},
    promo: a.promo || {},
    design: a.design || {},
    direction: a.direction || {},
    song_title: a.song_title ?? j.release.title,
    performer: a.performer ?? j.release.performer,
    composer: a.composer ?? j.release.composer,
    release_date: a.release_date ?? j.release.release_date ?? ""
  };
}
var infoSectionCount = (f) => 3 + (isMediaKind(f.project_kind) ? 2 : 0) + (f.project_kind === "pitching" ? 1 : 0) + (f.project_kind === "urgent" ? 1 : 0);
function TracksDetail({ f, setF, n = 2 }) {
  const upT = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, ...patch } : x) }));
  if (!(f.release_type === "EP" || f.release_type === "Album")) return null;
  return /* @__PURE__ */ jsxs4("div", { style: card, children: [
    /* @__PURE__ */ jsx4(Num, { id: "sec-tracks", n, title: L("Chi ti\u1EBFt t\u1EEBng track ({0})", f.release_type), sub: L("Kh\xF4ng b\u1EAFt bu\u1ED9c. \u0110\u1EC3 tr\u1ED1ng = gi\u1ED1ng th\xF4ng tin chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF.") }),
    (f.tracks || []).map((t, i) => /* @__PURE__ */ jsxs4("details", { style: { border: "1px solid #ececec", borderRadius: 12, padding: "10px 12px", marginTop: 10, background: "#fff" }, children: [
      /* @__PURE__ */ jsxs4("summary", { style: { cursor: "pointer", fontWeight: 700 }, children: [
        i + 1,
        ". ",
        t.title || `Track ${i + 1}`
      ] }),
      /* @__PURE__ */ jsx4(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: t.performer ?? f.performer ?? "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, performer: e.target.value } : x) })) }) }),
      /* @__PURE__ */ jsx4(Field, { label: L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist"), children: /* @__PURE__ */ jsx4("input", { style: inp, placeholder: f.featuring || "", value: t.featuring || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, featuring: e.target.value } : x) })) }) }),
      /* @__PURE__ */ jsxs4(Field, { label: /* @__PURE__ */ jsxs4(Fragment2, { children: [
        L("Preview Time (gi\xE2y)"),
        /* @__PURE__ */ jsx4(InfoTip, { text: L("Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.") })
      ] }), hint: L("(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)"), children: [
        /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8 }, children: [
          /* @__PURE__ */ jsx4("input", { style: inp, inputMode: "text", placeholder: L("vd 65 ho\u1EB7c 1:05"), onBlur: (e) => {
            const v = previewSeconds(e.target.value);
            if (v !== e.target.value) upT(i, { preview_time: v });
          }, value: t.preview_time || "", onChange: (e) => upT(i, { preview_time: e.target.value }) }),
          (t.preview_extra || []).length < 4 && /* @__PURE__ */ jsx4("button", { type: "button", title: L("Th\xEAm Preview Time"), "aria-label": L("Th\xEAm Preview Time"), onClick: () => upT(i, { preview_extra: [...t.preview_extra || [], ""] }), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR4}`, background: "#fff", color: OR_DK4, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" }, children: "+" })
        ] }),
        (t.preview_extra || []).length > 0 && /* @__PURE__ */ jsx4("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8, marginTop: 8 }, children: (t.preview_extra || []).map((v, xi) => /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 6 }, children: [
          /* @__PURE__ */ jsx4("input", { style: inp, inputMode: "text", placeholder: `Preview Time ${xi + 2} (vd 1:05)`, value: v, onBlur: (e) => {
            const pv = previewSeconds(e.target.value);
            if (pv !== e.target.value) upT(i, { preview_extra: t.preview_extra.map((y, yi) => yi === xi ? pv : y) });
          }, onChange: (e) => upT(i, { preview_extra: t.preview_extra.map((y, yi) => yi === xi ? e.target.value : y) }) }),
          /* @__PURE__ */ jsx4("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 Preview Time"), onClick: () => upT(i, { preview_extra: t.preview_extra.filter((_, yi) => yi !== xi) }), style: { flex: "0 0 auto", width: 36, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" }, children: "\xD7" })
        ] }, xi)) })
      ] }),
      [["composer", L("S\xE1ng t\xE1c / Composer")], ["lyricist", L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist")], ["producer", L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer")], ["mixer", L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer")]].map(([k, lb]) => /* @__PURE__ */ jsx4(Field, { label: lb, children: /* @__PURE__ */ jsx4("input", { style: inp, value: t[k] || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, [k]: e.target.value } : x) })) }) }, k)),
      /* @__PURE__ */ jsxs4(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), children: [
        /* @__PURE__ */ jsx4("textarea", { style: { ...inp, minHeight: 110, resize: "vertical" }, value: t.lyrics || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, lyrics: e.target.value } : x) })) }),
        /* @__PURE__ */ jsx4(LinkChips, { text: t.lyrics })
      ] })
    ] }, i))
  ] });
}
function InfoTip({ text }) {
  const [on, setOn] = useState2(false);
  return /* @__PURE__ */ jsxs4("span", { style: { position: "relative", display: "inline-block", marginLeft: 6, verticalAlign: "text-bottom", lineHeight: 1 }, children: [
    /* @__PURE__ */ jsx4("button", { type: "button", title: text, "aria-label": L("Gi\u1EA3i th\xEDch"), onClick: () => setOn((v) => !v), onBlur: () => setOn(false), style: { width: 17, height: 17, minHeight: 0, borderRadius: 9, border: `1px solid ${OR4}`, background: on ? OR4 : "#fff", color: on ? "#fff" : OR_DK4, fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, lineHeight: "15px" }, children: "i" }),
    on && /* @__PURE__ */ jsx4("span", { role: "tooltip", style: { position: "absolute", zIndex: 5, left: 0, top: 28, width: 260, maxWidth: "70vw", background: "#222", color: "#fff", fontSize: 13, lineHeight: 1.45, fontWeight: 500, borderRadius: 10, padding: "9px 12px", boxShadow: "0 4px 14px rgba(0,0,0,.25)" }, children: text })
  ] });
}
var isUrlOnly = (v) => /^https?:\/\/\S+$/i.test(String(v || "").trim());
var LYRICS_ACCEPT = ".docx,.doc,.pdf,.txt,.rtf,.odt,.md";
function LyricsField({ value, onChange, token = "", inboxKey = "" }) {
  const upload = token || inboxKey;
  return /* @__PURE__ */ jsxs4(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), hint: L("(d\xE1n link Drive / Docs ch\u1EE9a l\u1EDDi, ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t / paste a link or the full lyrics)"), children: [
    /* @__PURE__ */ jsx4("textarea", { style: { ...inp, minHeight: isUrlOnly(value) ? 64 : 180, resize: "vertical" }, value: value || "", onChange: (e) => onChange(e.target.value), placeholder: L("\u0110i\u1EC1n link lyric ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t \u1EDF \u0111\xE2y") }),
    isUrlOnly(value) && /* @__PURE__ */ jsx4("div", { style: { ...hintS, marginTop: 4, color: "#17652f" }, children: L("\u2713 \u0110ang d\xF9ng link l\u1EDDi b\xE0i h\xE1t.") }),
    /* @__PURE__ */ jsx4(LinkChips, { text: value }),
    upload && /* @__PURE__ */ jsx4("div", { style: { marginTop: 6 }, children: /* @__PURE__ */ jsx4(
      FileSlot,
      {
        noLink: true,
        token,
        inboxKey,
        field: "files.lyrics",
        accept: LYRICS_ACCEPT,
        label: L("Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t"),
        hint: L("Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt"),
        value: "",
        onChange: (url) => {
          const cur2 = String(value || "").trim();
          if (cur2 && !isUrlOnly(cur2) && !window.confirm(L("\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?"))) return;
          onChange(url);
        }
      }
    ) })
  ] });
}
function AiTaggingBlock({ f, setF, onReenter, onPolicy }) {
  const t = f.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
  const parts = t.parts || {};
  const isAll = t.level === "all" || t.level === "some" && parts.song && parts.beat && parts.vocal;
  const put = (patch, ev) => setF((o) => {
    const cur2 = o.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
    const evs = [...cur2.events || [], ...ev ? [{ ev, at: (/* @__PURE__ */ new Date()).toISOString() }] : []].slice(-30);
    return { ...o, ai_tagging: { ...cur2, ...patch, events: evs } };
  });
  const opt2 = (value, text) => /* @__PURE__ */ jsxs4("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", border: `1px solid ${t.level === value ? OR4 : "#e5e5e5"}`, background: t.level === value ? "#fff7f0" : "#fff", borderRadius: 10, cursor: "pointer", marginTop: 8 }, children: [
    /* @__PURE__ */ jsx4("input", { type: "radio", name: "ai-tag-level", checked: t.level === value, onChange: () => put({ level: value }, "choose_" + value), style: { width: 20, height: 20, marginTop: 1, accentColor: OR4, flexShrink: 0 } }),
    /* @__PURE__ */ jsx4("span", { style: { fontSize: 14.5, lineHeight: 1.4 }, children: text })
  ] });
  const sub = (key, text, who) => /* @__PURE__ */ jsxs4("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", cursor: "pointer" }, children: [
    /* @__PURE__ */ jsx4("input", { type: "checkbox", checked: !!parts[key], onChange: (e) => put({ parts: { ...parts, [key]: e.target.checked } }, e.target.checked ? "tick_" + key : null), style: { width: 20, height: 20, marginTop: 1, accentColor: OR4, flexShrink: 0 } }),
    /* @__PURE__ */ jsxs4("span", { style: { fontSize: 14, lineHeight: 1.4 }, children: [
      text,
      /* @__PURE__ */ jsx4("span", { style: { display: "block", color: "#777", fontSize: 12.5 }, children: who })
    ] })
  ] }, key);
  return /* @__PURE__ */ jsxs4("div", { id: "e-ai-tag", style: { marginTop: 14, borderRadius: 10 }, children: [
    /* @__PURE__ */ jsxs4("label", { style: { fontWeight: 700, fontSize: 14 }, children: [
      "AI Tagging ",
      /* @__PURE__ */ jsx4("span", { style: { color: "#d12a1c" }, children: "*" })
    ] }),
    /* @__PURE__ */ jsx4("p", { style: { margin: "4px 0 0", fontSize: 13, color: "#555", lineHeight: 1.45 }, children: L("Cho bi\u1EBFt AI c\xF3 \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\xE1ng k\u1EC3 trong s\u1EA3n ph\u1EA9m n\xE0y hay kh\xF4ng. C\xE1c c\u1EDD n\xE0y \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi c\xE1c DSP g\u1EAFn nh\xE3n n\u1ED9i dung AI \u1EDF c\u1EA5p s\u1EA3n ph\u1EA9m.") }),
    opt2("none", L("Kh\xF4ng s\u1EED d\u1EE5ng AI \u0111\u1EC3 t\u1EA1o ra s\u1EA3n ph\u1EA9m n\xE0y")),
    opt2("some", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ED9t s\u1ED1 ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")),
    t.level === "some" && !isAll && /* @__PURE__ */ jsxs4("div", { style: { margin: "4px 0 0 30px", borderLeft: `3px solid ${BORDER}`, paddingLeft: 8 }, children: [
      sub("song", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 s\xE1ng t\xE1c b\xE0i h\xE1t (l\u1EDDi v\xE0 nh\u1EA1c)"), L("Li\xEAn quan: Nh\u1EA1c s\u0129 (Composer) + T\xE1c gi\u1EA3 l\u1EDDi (Lyricist)")),
      sub("beat", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o beat c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Producer + Mixer")),
      sub("vocal", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o vocal c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Ngh\u1EC7 s\u0129 ch\xEDnh + Featuring"))
    ] }),
    opt2("all", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ECDi ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")),
    isAll && /* @__PURE__ */ jsxs4("div", { role: "alert", style: { marginTop: 10, padding: "12px 14px", border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12 }, children: [
      /* @__PURE__ */ jsxs4("b", { style: { color: "#b3261e", fontSize: 14.5 }, children: [
        "\u26A0\uFE0F ",
        L("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n (100%) b\u1EB1ng AI.")
      ] }),
      /* @__PURE__ */ jsx4("p", { style: { margin: "6px 0 10px", fontSize: 14, lineHeight: 1.45 }, children: L("B\u1EA1n c\xF3 mu\u1ED1n t\u1EA1o s\u1EA3n ph\u1EA9m c\xF3 vocal ng\u01B0\u1EDDi th\u1EADt, ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng kh\xF4ng?") }),
      /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx4("button", { type: "button", onClick: () => {
          put({ level: "", parts: { song: false, beat: false, vocal: false } }, "reenter_human");
          if (onReenter) onReenter();
        }, style: { padding: "10px 14px", borderRadius: 10, border: "none", background: OR4, color: "#fff", fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }, children: L("C\xF3, t\xF4i s\u1EBD nh\u1EADp l\u1EA1i th\xF4ng tin") }),
        /* @__PURE__ */ jsx4("button", { type: "button", onClick: () => {
          put({ level: "", parts: { song: false, beat: false, vocal: false } }, "decline_human");
          if (onPolicy) onPolicy();
        }, style: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }, children: L("Kh\xF4ng") })
      ] })
    ] })
  ] });
}
var KIND_KEYS = { audio: "audio_kind", artwork: "artwork_kind" };
function KindSwitch({ label, value, onChange }) {
  const cur2 = value === "demo" ? "demo" : "final";
  return /* @__PURE__ */ jsx4("div", { role: "radiogroup", "aria-label": L("Lo\u1EA1i {0}", label), style: { display: "flex", border: `1px solid ${OR4}`, borderRadius: 999, overflow: "hidden", background: "#fff" }, children: [["demo", "Demo"], ["final", L("Ch\xEDnh th\u1EE9c")]].map(([k, lb]) => /* @__PURE__ */ jsx4("button", { type: "button", role: "radio", "aria-checked": cur2 === k, onClick: () => onChange(k), style: { border: "none", cursor: "pointer", padding: "5px 10px", minHeight: 0, fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", background: cur2 === k ? OR4 : "#fff", color: cur2 === k ? "#fff" : OR_DK4, whiteSpace: "nowrap" }, children: lb }, k)) });
}
function ReleaseInfoSections({ token, inboxKey = "", f, setF, genreOpts = [], n0 = 1, core = true }) {
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const setIn = (grp, k, v) => setF((o) => ({ ...o, [grp]: { ...o[grp] || {}, [k]: v } }));
  const setGenre = (i, v) => setF((o) => ({ ...o, genres: o.genres.map((g, x) => x === i ? v : g) }));
  const dl = deadlineCheck(f.project_kind, f.release_date);
  const dOnly = isDeliverOnly(f);
  const tr = core && (f.release_type === "EP" || f.release_type === "Album") ? 1 : 0;
  return /* @__PURE__ */ jsxs4(Fragment2, { children: [
    /* @__PURE__ */ jsxs4("div", { style: card, children: [
      /* @__PURE__ */ jsx4(Num, { id: "sec-extra", n: n0 + 0, title: core ? L("D\u1EEF li\u1EC7u s\u1EA3n ph\u1EA9m (Metadata)") : L("Metadata b\u1ED5 sung / Extra metadata") }),
      core && /* @__PURE__ */ jsxs4(Fragment2, { children: [
        /* @__PURE__ */ jsx4(InfoPasteImport, { f, setF }),
        /* @__PURE__ */ jsx4(Field, { label: L("T\xEAn s\u1EA3n ph\u1EA9m / Product title *"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.song_title, onChange: (e) => set("song_title", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist *"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.performer, onChange: (e) => set("performer", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist"), hint: L("(n\u1EBFu c\xF3 / if any)"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.featuring || "", onChange: (e) => set("featuring", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: /* @__PURE__ */ jsxs4(Fragment2, { children: [
          L("S\xE1ng t\xE1c / Composer *"),
          /* @__PURE__ */ jsx4(InfoTip, { text: composerRule() })
        ] }), hint: L("(t\xEAn th\u1EADt c\u1EE7a ng\u01B0\u1EDDi s\xE1ng t\xE1c / the composer's real name)"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.composer, onChange: (e) => set("composer", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist"), hint: L("(n\u1EBFu kh\xE1c ng\u01B0\u1EDDi s\xE1ng t\xE1c / if different from the composer)"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.lyricist, onChange: (e) => set("lyricist", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.producer, onChange: (e) => set("producer", e.target.value) }) }),
        /* @__PURE__ */ jsx4(Field, { label: L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer"), children: /* @__PURE__ */ jsx4("input", { style: inp, value: f.mixer, onChange: (e) => set("mixer", e.target.value) }) }),
        /* @__PURE__ */ jsx4(LyricsField, { token, inboxKey, value: f.lyrics, onChange: (v) => set("lyrics", v) })
      ] }),
      /* @__PURE__ */ jsx4(Field, { label: L("Th\u1EC3 lo\u1EA1i / Genre"), hint: L("(t\u1ED1i \u0111a 02 th\u1EC3 lo\u1EA1i m\xF4 t\u1EA3 \u0111\xFAng nh\u1EA5t v\u1EC1 b\xE0i h\xE1t / up to 2 genres that best describe the song)"), children: /* @__PURE__ */ jsx4("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: f.genres.slice(0, 2).map((g, i) => genreOpts.length ? /* @__PURE__ */ jsxs4("select", { style: { ...inp, flex: "1 1 180px", width: "auto" }, value: g, onChange: (e) => setGenre(i, e.target.value), children: [
        /* @__PURE__ */ jsx4("option", { value: "", children: L("\u2014 Th\u1EC3 lo\u1EA1i {0} \u2014", i + 1) }),
        genreOpts.filter((o) => o.value === g || !f.genres.includes(o.value)).map((o) => /* @__PURE__ */ jsx4("option", { value: o.value, children: o.label }, o.value)),
        g && !genreOpts.some((o) => o.value === g) && /* @__PURE__ */ jsx4("option", { value: g, children: g })
      ] }, i) : /* @__PURE__ */ jsx4("input", { style: { ...inp, flex: "1 1 180px", width: "auto" }, placeholder: L("Th\u1EC3 lo\u1EA1i {0}", i + 1), value: g, onChange: (e) => setGenre(i, e.target.value) }, i)) }) }),
      !(f.release_type === "EP" || f.release_type === "Album") && /* @__PURE__ */ jsxs4(Field, { label: /* @__PURE__ */ jsxs4(Fragment2, { children: [
        L("Preview Time (gi\xE2y)"),
        /* @__PURE__ */ jsx4(InfoTip, { text: L("Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.") })
      ] }), hint: L("(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)"), children: [
        /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8 }, children: [
          /* @__PURE__ */ jsx4("input", { style: inp, inputMode: "text", placeholder: L("vd 65 ho\u1EB7c 1:05"), onBlur: (e) => {
            const v = previewSeconds(e.target.value);
            if (v !== e.target.value) set("preview_time", v);
          }, value: f.preview_time, onChange: (e) => set("preview_time", e.target.value) }),
          (f.preview_extra || []).length < 4 && /* @__PURE__ */ jsx4("button", { type: "button", title: L("Th\xEAm Preview Time"), "aria-label": L("Th\xEAm Preview Time"), onClick: () => set("preview_extra", [...f.preview_extra || [], ""]), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR4}`, background: "#fff", color: OR_DK4, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" }, children: "+" })
        ] }),
        (f.preview_extra || []).length > 0 && /* @__PURE__ */ jsx4("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8, marginTop: 8 }, children: (f.preview_extra || []).map((v, xi) => /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 6 }, children: [
          /* @__PURE__ */ jsx4("input", { style: inp, inputMode: "text", placeholder: `Preview Time ${xi + 2} (vd 1:05)`, value: v, onBlur: (e) => {
            const pv = previewSeconds(e.target.value);
            if (pv !== e.target.value) set("preview_extra", f.preview_extra.map((y, yi) => yi === xi ? pv : y));
          }, onChange: (e) => set("preview_extra", f.preview_extra.map((y, yi) => yi === xi ? e.target.value : y)) }),
          /* @__PURE__ */ jsx4("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 Preview Time"), onClick: () => set("preview_extra", f.preview_extra.filter((_, yi) => yi !== xi)), style: { flex: "0 0 auto", width: 36, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" }, children: "\xD7" })
        ] }, xi)) })
      ] }),
      /* @__PURE__ */ jsx4(ProfilePicker, { f, set })
    ] }),
    core && /* @__PURE__ */ jsx4(TracksDetail, { f, setF, n: n0 + 1 }),
    /* @__PURE__ */ jsxs4("div", { style: card, children: [
      /* @__PURE__ */ jsx4(Num, { id: "sec-time", n: n0 + 1 + tr, title: L("Th\u1EDDi gian ph\xE1t h\xE0nh"), sub: L("\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t.") }),
      /* @__PURE__ */ jsx4("label", { style: lab, children: L("Lo\u1EA1i d\u1EF1 \xE1n *") }),
      PROJECT_KINDS.map((k) => /* @__PURE__ */ jsxs4("label", { style: optBox(f.project_kind === k.key), children: [
        /* @__PURE__ */ jsx4("input", { type: "radio", name: "kind", checked: f.project_kind === k.key, onChange: () => set("project_kind", k.key), style: { width: 20, height: 20, accentColor: OR4, marginTop: 2 } }),
        /* @__PURE__ */ jsxs4("span", { children: [
          k.label,
          /* @__PURE__ */ jsx4("span", { style: { display: "block", ...hintS }, children: k.sub })
        ] })
      ] }, k.key)),
      /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx4("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx4(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh *"), children: /* @__PURE__ */ jsx4("input", { type: "date", style: inp, value: f.release_date, onChange: (e) => set("release_date", e.target.value) }) }) }),
        /* @__PURE__ */ jsx4("div", { style: { flex: "1 1 160px" }, children: /* @__PURE__ */ jsx4(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), children: /* @__PURE__ */ jsx4("input", { type: "time", style: inp, value: f.release_time, onChange: (e) => set("release_time", e.target.value) }) }) })
      ] }),
      /* @__PURE__ */ jsxs4("div", { style: { marginTop: 10, padding: "10px 14px", borderRadius: 12, fontSize: 14, fontWeight: 700, background: dl.level === "warn" ? "#fdecec" : dl.level === "ok" ? "#e9f7ee" : "#f1f1f1", color: dl.level === "warn" ? "#a01818" : dl.level === "ok" ? "#17652f" : "#444" }, children: [
        dl.level === "warn" ? "\u26A0\uFE0F " : dl.level === "ok" ? "\u2705 " : "\u2139\uFE0F ",
        dl.text
      ] }),
      dl.late && /* @__PURE__ */ jsxs4("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", marginTop: 8, padding: "10px 12px", background: "#fff", border: `1px solid ${f.late_ack ? OR4 : "#f3b4b4"}`, borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 600 }, children: [
        /* @__PURE__ */ jsx4("input", { type: "checkbox", checked: !!f.late_ack, onChange: (e) => set("late_ack", e.target.checked), style: { width: 20, height: 20, accentColor: OR4, marginTop: 1, flex: "none" } }),
        /* @__PURE__ */ jsx4("span", { children: L("T\xF4i hi\u1EC3u d\u1EF1 \xE1n g\u1EEDi ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n t\u1ED1i thi\u1EC3u \u2014 VIEENT c\xF3 th\u1EC3 kh\xF4ng k\u1ECBp h\u1ED7 tr\u1EE3 \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh. *") })
      ] }),
      /* @__PURE__ */ jsx4("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: /* @__PURE__ */ jsx4("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx4(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh demo TikTok"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx4("input", { type: "date", style: inp, value: f.tiktok_demo_date, onChange: (e) => {
        const v = e.target.value;
        setF((o) => ({ ...o, tiktok_demo_date: v, ...isPastLocal(v) ? {} : { demo_links: [] } }));
      } }) }) }) }),
      isPastLocal(f.tiktok_demo_date) && /* @__PURE__ */ jsx4(Field, { label: "Link sound demo", hint: L("(m\u1ED7i link m\u1ED9t d\xF2ng \u2014 b\u1EA5m + \u0111\u1EC3 th\xEAm)"), children: (f.demo_links && f.demo_links.length ? f.demo_links : [""]).map((v, xi, arr) => /* @__PURE__ */ jsxs4("div", { style: { display: "flex", gap: 8, marginTop: xi ? 8 : 0 }, children: [
        /* @__PURE__ */ jsx4("input", { id: `fld-demo-${xi}`, style: inp, type: "url", inputMode: "url", placeholder: "https://www.tiktok.com/music/\u2026", value: v, onChange: (e) => set("demo_links", arr.map((y, yi) => yi === xi ? e.target.value : y)) }),
        xi === arr.length - 1 && arr.length < 10 ? /* @__PURE__ */ jsx4("button", { type: "button", title: L("Th\xEAm link"), "aria-label": L("Th\xEAm link sound demo"), onClick: () => set("demo_links", [...arr, ""]), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR4}`, background: "#fff", color: OR_DK4, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" }, children: "+" }) : arr.length > 1 ? /* @__PURE__ */ jsx4("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 link"), onClick: () => set("demo_links", arr.filter((_, yi) => yi !== xi)), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" }, children: "\xD7" }) : null
      ] }, xi)) })
    ] }),
    /* @__PURE__ */ jsxs4("div", { style: card, children: [
      /* @__PURE__ */ jsx4(Num, { id: "sec-files", n: n0 + 2 + tr, title: L("File s\u1EA3n ph\u1EA9m"), sub: L("B\u1EA5m T\u1EA3i l\xEAn \u0111\u1EC3 g\u1EEDi th\u1EB3ng v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (t\u1ED1i \u0111a 500MB/file), ho\u1EB7c d\xE1n link n\u1EBFu file l\u1EDBn h\u01A1n.") }),
      FILE_FIELDS.map((x) => /* @__PURE__ */ jsx4(
        FileSlot,
        {
          token,
          inboxKey,
          field: `files.${x.key}`,
          label: x.label + (x.key === "audio" || x.key === "artwork" ? " *" : ""),
          hint: x.hint,
          value: f.files?.[x.key],
          onChange: (v) => setIn("files", x.key, v),
          inlineExtra: KIND_KEYS[x.key] ? /* @__PURE__ */ jsx4(KindSwitch, { label: x.label, value: f[KIND_KEYS[x.key]], onChange: (v) => set(KIND_KEYS[x.key], v) }) : null
        },
        x.key
      ))
    ] }),
    /* @__PURE__ */ jsx4("div", { style: { ...card, border: `2px solid ${dOnly ? OR4 : BORDER}`, padding: "16px 18px" }, children: !f.project_kind ? /* @__PURE__ */ jsxs4("span", { children: [
      /* @__PURE__ */ jsx4("b", { children: L('Ch\u1ECDn "Lo\u1EA1i d\u1EF1 \xE1n" \u1EDF tr\xEAn') }),
      " ",
      L("\u0111\u1EC3 bi\u1EBFt c\u1EA7n \u0111i\u1EC1n th\xEAm ph\u1EA7n n\xE0o.")
    ] }) : dOnly ? /* @__PURE__ */ jsxs4("span", { children: [
      /* @__PURE__ */ jsx4("b", { children: L("Ch\u1EC9 ph\xE1t h\xE0nh / Only deliver") }),
      /* @__PURE__ */ jsx4("span", { style: { display: "block", ...hintS, marginTop: 2 }, children: L("V\u1EDBi lo\u1EA1i d\u1EF1 \xE1n n\xE0y, b\u1EA1n kh\xF4ng c\u1EA7n \u0111i\u1EC1n c\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung v\xE0 Thi\u1EBFt k\u1EBF.") })
    ] }) : /* @__PURE__ */ jsxs4("span", { children: [
      /* @__PURE__ */ jsx4("b", { children: (PROJECT_KINDS.find((k) => k.key === f.project_kind) || {}).label }),
      /* @__PURE__ */ jsx4("span", { style: { display: "block", ...hintS, marginTop: 2 }, children: L("C\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 n\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi v\xE0 b\u1ED5 sung sau cho VIEENT. B\u1EA1n c\u1EA7n ch\u1ECDn \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng \u1EDF cu\u1ED1i.") })
    ] }) }),
    isMediaKind(f.project_kind) && /* @__PURE__ */ jsxs4(Fragment2, { children: [
      /* @__PURE__ */ jsxs4("div", { style: card, children: [
        /* @__PURE__ */ jsx4(Num, { id: "sec-promo", n: n0 + 3 + tr, title: L("T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng (Promo assets)"), sub: L("Kh\xF4ng b\u1EAFt bu\u1ED9c. N\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi sau v\xE0 c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT.") }),
        PROMO_FIELDS.map((x) => /* @__PURE__ */ jsx4(FileSlot, { token, inboxKey, field: `promo.${x.key}`, label: x.label, hint: x.hint, value: f.promo?.[x.key], onChange: (v) => setIn("promo", x.key, v) }, x.key)),
        /* @__PURE__ */ jsx4("h3", { style: { margin: "22px 0 0", fontSize: 17 }, children: L("\u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung") }),
        DIRECTION_FIELDS.map((x) => /* @__PURE__ */ jsxs4(Field, { label: x.label, hint: x.hint, children: [
          /* @__PURE__ */ jsx4("textarea", { style: { ...inp, minHeight: 80, resize: "vertical" }, value: f.direction?.[x.key] || "", onChange: (e) => setIn("direction", x.key, e.target.value) }),
          /* @__PURE__ */ jsx4(LinkChips, { text: f.direction?.[x.key] })
        ] }, x.key))
      ] }),
      f.project_kind === "pitching" && /* @__PURE__ */ jsxs4("div", { style: card, children: [
        /* @__PURE__ */ jsx4(Num, { n: n0 + 4 + tr, title: L("T\u01B0 li\u1EC7u thi\u1EBFt k\u1EBF (Design specs)"), sub: L("\xC1p d\u1EE5ng cho c\xE1c d\u1EF1 \xE1n \u0111\u0103ng k\xFD Pitching Editorial Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1.") }),
        DESIGN_FIELDS.map((x) => /* @__PURE__ */ jsx4(FileSlot, { token, inboxKey, field: `design.${x.key}`, label: x.label, hint: x.hint, value: f.design?.[x.key], onChange: (v) => setIn("design", x.key, v) }, x.key))
      ] })
    ] }),
    hasPackageKind(f.project_kind) && /* @__PURE__ */ jsxs4("div", { style: card, children: [
      /* @__PURE__ */ jsx4(Num, { id: "sec-package", n: n0 + 3 + tr + (isMediaKind(f.project_kind) ? 1 : 0) + (f.project_kind === "pitching" ? 1 : 0), title: L("\u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng"), sub: L('Ch\u1ECDn m\u1ED9t l\u1EF1a ch\u1ECDn. N\u1EBFu b\u1EA1n kh\xF4ng ch\u1ECDn, h\u1EC7 th\u1ED1ng m\u1EB7c \u0111\u1ECBnh l\xE0 "VIEENT \u0111\u1EC1 xu\u1EA5t".') }),
      SUPPORT_PACKAGES.map((p) => /* @__PURE__ */ jsxs4("label", { style: optBox((f.support_package || "vieent") === p.key), children: [
        /* @__PURE__ */ jsx4("input", { type: "radio", name: "support_package", checked: (f.support_package || "vieent") === p.key, onChange: () => set("support_package", p.key), style: { width: 20, height: 20, accentColor: OR4, marginTop: 2 } }),
        /* @__PURE__ */ jsx4("span", { children: p.label })
      ] }, p.key))
    ] }),
    /* @__PURE__ */ jsxs4("div", { style: card, children: [
      /* @__PURE__ */ jsx4("h2", { style: { margin: 0, fontSize: 21 }, children: L("Ghi ch\xFA th\xEAm / Note") }),
      /* @__PURE__ */ jsx4("div", { style: { ...hintS, margin: "6px 0 8px" }, children: L("B\u1EA5t c\u1EE9 \u0111i\u1EC1u g\xEC b\u1EA1n mu\u1ED1n VIEENT l\u01B0u \xFD v\u1EC1 s\u1EA3n ph\u1EA9m n\xE0y (kh\xF4ng b\u1EAFt bu\u1ED9c).") }),
      /* @__PURE__ */ jsx4("textarea", { style: { ...inp, minHeight: 200, resize: "vertical" }, value: f.note || "", maxLength: 3e3, onChange: (e) => set("note", e.target.value), placeholder: L("Ghi ch\xFA / l\u01B0u \xFD th\xEAm\u2026") }),
      /* @__PURE__ */ jsx4(LinkChips, { text: f.note })
    ] })
  ] });
}

// lib/ReleaseIntroStep.js
import { useEffect as useEffect2, useState as useState3 } from "react";
import { Fragment as Fragment3, jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
var RELEASE_TYPES = [{ key: "Single", label: "Single" }, { key: "EP", label: "EP" }, { key: "Album", label: "Album" }];
var SPOTIFY_GUIDE_URL = "https://providersupport.spotify.com/article/spotify-metadata-style-guide-msg";
var typeRule = () => [
  L("Quy t\u1EAFc Spotify ph\xE2n lo\u1EA1i Single / EP / Album:"),
  L("\u2022 S\u1EA3n ph\u1EA9m 1 track: t\xEAn s\u1EA3n ph\u1EA9m ph\u1EA3i tr\xF9ng t\xEAn track."),
  L("\u2022 1\u20133 track, t\u1ED5ng \u2264 30 ph\xFAt: l\xE0 Single (tr\u1EEB khi ngh\u1EC7 s\u0129/label mu\u1ED1n ph\xE1t h\xE0nh l\xE0 EP)."),
  L("\u2022 4\u20136 track, t\u1ED5ng \u2264 30 ph\xFAt: l\xE0 EP (tr\u1EEB khi mu\u1ED1n ph\xE1t h\xE0nh l\xE0 Single)."),
  L("\u2022 C\xF9ng 1 b\xE0i \u1EDF nhi\u1EC1u phi\xEAn b\u1EA3n: l\xE0 Single (tr\u1EEB khi ngh\u1EC7 s\u0129/label g\u1ECDi r\xF5 l\xE0 EP)."),
  L("\u2022 \u0110\u1EA1t ti\xEAu ch\xED tr\xEAn m\xE0 kh\xF4ng ch\u1ECDn Single/EP: Spotify c\xF3 th\u1EC3 t\u1EF1 hi\u1EC3n th\u1ECB l\xE0 Single/EP."),
  L("\u2022 H\u01A1n 6 track ho\u1EB7c > 30 ph\xFAt: v\u1EABn c\xF3 th\u1EC3 l\xE0 Single ho\u1EB7c EP theo \xFD ngh\u1EC7 s\u0129/label."),
  L("\u2022 Kh\xF4ng ghi \u201CSingle\u201D / \u201CEP\u201D trong t\xEAn s\u1EA3n ph\u1EA9m hay version, tr\u1EEB khi l\xE0 m\u1ED9t ph\u1EA7n t\xEAn g\u1ED1c (vd Elastica - 6 Track EP).")
].join("\n");
var sec = { margin: "0 0 16px" };
var warn = { display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 12px", background: "#fffdf3", border: "1px solid #f1e3a6", borderRadius: 12, margin: "10px 0" };
var dot = (c) => /* @__PURE__ */ jsx5("span", { style: { color: c, fontSize: 13, lineHeight: "22px", flex: "none" }, children: "\u25CF" });
var PROJECTS = [
  { get name() {
    return L("D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng");
  }, get min() {
    return L("Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y");
  }, get why() {
    return L("D\xE0nh cho c\xE1c d\u1EF1 \xE1n mu\u1ED1n Pitching Playlist/Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng v\xE0 nh\u1EADn h\u1ED7 tr\u1EE3 \u0111\u1ED3ng h\xE0nh truy\u1EC1n th\xF4ng t\u1EEB VIEENT.");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching)");
  }, get min() {
    return L("Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c");
  }, get why() {
    return L("Ph\xE1t h\xE0nh chu\u1EA9n quy tr\xECnh, k\u1EF9 thu\u1EADt v\xE0 \u0111\u1EA3m b\u1EA3o \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh.");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh");
  }, get min() {
    return L("G\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y");
  }, get why() {
    return L("D\xE0nh cho d\u1EF1 \xE1n c\u1EA7n VIEENT h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng sau khi s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh (kh\xF4ng Pitching tr\u01B0\u1EDBc ph\xE1t h\xE0nh).");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n G\u1EA5p (Ph\xE1t h\xE0nh trong 24 - 48h)");
  }, get min() {
    return L("T\xF9y theo t\u1EEBng n\u1EC1n t\u1EA3ng");
  }, get why() {
    return L("\u2022 TikTok: T\u1ED1i thi\u1EC3u 24h.\n\u2022 Zing MP3: T\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn t\u1EEB Th\u1EE9 2 \u2013 Th\u1EE9 5).\n\u2022 Meta (Facebook/Instagram): T\u1ED1i thi\u1EC3u 04 ng\xE0y.");
  } }
];
function AiPolicyBody() {
  const items = [
    [L("1. Kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI"), L("Kh\xF4ng ti\u1EBFp nh\u1EADn c\xE1c s\u1EA3n ph\u1EA9m m\xE0 c\u1EA3 beat v\xE0 vocal \u0111\u1EC1u \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.")],
    [L("2. B\u1EAFt bu\u1ED9c c\xF3 b\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt"), L("M\u1ED7i t\xE1c ph\u1EA9m ph\u1EA3i c\xF3 m\u1ED9t b\u1EA3n g\u1ED1c do ca s\u0129 th\u1EADt th\u1EC3 hi\u1EC7n. B\u1EA3n g\u1ED1c n\xE0y \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh c\xF3 s\u1EED d\u1EE5ng AI.")],
    [L("3. Beat ph\u1EA3i c\xF3 s\u1EF1 s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi"), L("Beat ph\u1EA3i \u0111\u01B0\u1EE3c ch\u1EC9nh s\u1EEDa ho\u1EB7c s\u1EA3n xu\u1EA5t l\u1EA1i, th\u1EC3 hi\u1EC7n r\xF5 s\u1EF1 can thi\u1EC7p s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi, kh\xF4ng d\xF9ng nguy\xEAn b\u1EA3n do AI t\u1EA1o ra.")],
    [L("4. Cung c\u1EA5p file multitrack (stems)"), L("\u0110\u1ED1i t\xE1c cam k\u1EBFt cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 file multitrack (stems) khi VIEENT ho\u1EB7c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i y\xEAu c\u1EA7u.")],
    [L("5. S\u1EED d\u1EE5ng t\xE0i kho\u1EA3n AI c\xF3 quy\u1EC1n th\u01B0\u01A1ng m\u1EA1i"), L("N\u1EBFu s\u1EED d\u1EE5ng Suno, Udio ho\u1EB7c b\u1EA5t k\u1EF3 n\u1EC1n t\u1EA3ng t\u1EA1o nh\u1EA1c AI n\xE0o kh\xE1c, \u0111\u1ED1i t\xE1c ph\u1EA3i d\xF9ng g\xF3i tr\u1EA3 ph\xED (Pro / Premium / Creator\u2026) c\xF3 bao g\u1ED3m quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i (Commercial Rights).")],
    [L("6. Cam k\u1EBFt v\u1EC1 quy\u1EC1n v\xE0 tr\xE1ch nhi\u1EC7m"), L("\u0110\u1ED1i t\xE1c cam k\u1EBFt c\xF3 \u0111\u1EA7y \u0111\u1EE7 quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i \u0111\u1ED1i v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EF1 ch\u1ECBu to\xE0n b\u1ED9 tr\xE1ch nhi\u1EC7m n\u1EBFu ph\xE1t sinh tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.")]
  ];
  return /* @__PURE__ */ jsxs5(Fragment3, { children: [
    /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 10px" }, children: L("\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT \xE1p d\u1EE5ng c\xE1c quy \u0111\u1ECBnh sau v\u1EDBi m\u1ECDi s\u1EA3n ph\u1EA9m \xE2m nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng c\xF4ng ngh\u1EC7 AI:") }),
    items.map(([t, b]) => /* @__PURE__ */ jsxs5("div", { style: { background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 }, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: t }),
      /* @__PURE__ */ jsx5("div", { style: { marginTop: 4 }, children: b })
    ] }, t)),
    /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 0", fontWeight: 700 }, children: L("VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i ph\xE1t h\xE0nh ho\u1EB7c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m vi ph\u1EA1m c\xE1c quy \u0111\u1ECBnh tr\xEAn.") })
  ] });
}
function CoverPolicyBody() {
  const box = { background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 };
  const conds = [L("1. Ghi \u0111\xFAng t\xE1c gi\u1EA3 g\u1ED1c trong metadata."), L("2. D\xF9ng ngh\u1EC7 danh ri\xEAng, kh\xF4ng d\xF9ng t\xEAn ngh\u1EC7 s\u0129 g\u1ED1c hay t\xEAn d\u1EC5 g\xE2y nh\u1EA7m l\u1EABn."), L("3. ISRC m\u1EDBi, kh\xF4ng d\xF9ng l\u1EA1i ISRC c\u1EE7a b\u1EA3n g\u1ED1c hay b\u1EA3n kh\xE1c."), L("4. T\xEAn b\xE0i/ version kh\xF4ng nh\u1EAFc ngh\u1EC7 s\u0129 g\u1ED1c (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026)."), L("5. Kh\xF4ng gi\u1EA3 gi\u1ECDng ngh\u1EC7 s\u0129 kh\xE1c, k\u1EC3 c\u1EA3 gi\u1ECDng AI.")];
  return /* @__PURE__ */ jsxs5(Fragment3, { children: [
    /* @__PURE__ */ jsxs5("div", { style: { ...box, marginTop: 8 }, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: L("COVER & SOUNDALIKE") }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("Soundalike \u2013 VIEENT kh\xF4ng nh\u1EADn:") }),
        " ",
        L("b\u1EA3n b\u1EAFt ch\u01B0\u1EDBc b\u1EA3n g\u1ED1c t\u1EDBi m\u1EE9c kh\xF3 ph\xE2n bi\u1EC7t (gi\u1ECDng, \xE2m s\u1EAFc, ph\u1ED1i, s\u1EA3n xu\u1EA5t), k\u1EC3 c\u1EA3 speed up, slowed, \u0111\u1ED5i tempo. Ch\u1EC9 nh\u1EADn khi do ngh\u1EC7 s\u0129 g\u1ED1c l\xE0m ho\u1EB7c c\xF3 v\u0103n b\u1EA3n cho ph\xE9p c\u1EE7a ch\u1EE7 s\u1EDF h\u1EEFu b\u1EA3n ghi g\u1ED1c.")
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "6px 0 2px" }, children: /* @__PURE__ */ jsx5("b", { children: L("Cover \u2013 ch\u1EC9 nh\u1EADn khi c\xF3 c\xE1ch th\u1EC3 hi\u1EC7n ri\xEAng v\xE0 \u0111\u1EE7 5 \u0111i\u1EC1u ki\u1EC7n:") }) }),
      conds.map((c) => /* @__PURE__ */ jsx5("div", { style: { paddingLeft: 10 }, children: c }, c))
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: box, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: L("HIDDEN RECORDING (TIKTOK)") }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("Hidden Recording \u2013 VIEENT kh\xF4ng nh\u1EADn:") }),
        " ",
        L("b\u1EA3n thu ch\u1EE9a b\xE0i h\xE1t kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p nh\u01B0ng c\u1ED1 t\xECnh che gi\u1EA5u (bi\u1EBFn \u0111\u1ED5i \xE2m thanh) ho\u1EB7c khai metadata sai l\u1EC7ch \u0111\u1EC3 l\u1ECDt b\u1ED9 l\u1ECDc ki\u1EC3m duy\u1EC7t, chi\u1EBFm doanh thu t\u1EEB video UGC.")
      ] }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("H\u1EADu qu\u1EA3:") }),
        " ",
        L("b\u1ECB g\u1EE1 kh\u1ECFi th\u01B0 vi\u1EC7n nh\u1EA1c TikTok, lo\u1EA1i kh\u1ECFi h\u1EC7 th\u1ED1ng qu\xE9t UGC, kh\xF4ng \u0111\u01B0\u1EE3c t\xEDnh doanh thu; ph\xED"),
        " ",
        /* @__PURE__ */ jsx5("b", { children: L("10 USD/b\u1EA3n") }),
        " ",
        L("tr\u1EEB v\xE0o doanh thu th\xE1ng. G\u1EEDi l\u1EA1i v\u1EDBi m\xE3 \u0111\u1ECBnh danh m\u1EDBi m\xE0 v\u1EABn vi ph\u1EA1m s\u1EBD b\u1ECB ph\u1EA1t ti\u1EBFp.")
      ] })
    ] }),
    /* @__PURE__ */ jsxs5("p", { style: { margin: "8px 0 0", fontWeight: 700 }, children: [
      "\u26D4 ",
      L("Label vi ph\u1EA1m t\u1EEB 2 l\u1EA7n tr\u1EDF l\xEAn, VIEENT s\u1EBD ng\u01B0ng nh\u1EADn ph\xE1t h\xE0nh t\u1EEB label \u0111\xF3.")
    ] }),
    /* @__PURE__ */ jsx5("p", { style: { margin: "6px 0 0", fontSize: 12, color: "#666" }, children: L("\xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh qua VIEENT \xB7 Cover & Soundalike theo Spotify Covers and Soundalike Policy \xB7 Hidden Recording theo TikTok Problematic Delivery Penalty Program") })
  ] });
}
function LabelPick({ value, onChange }) {
  return /* @__PURE__ */ jsx5("input", { style: inp, value: value || "", maxLength: 120, autoComplete: "off", onChange: (e) => onChange(e.target.value), placeholder: L("G\xF5 t\xEAn h\xE3ng \u0111\u0129a (ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)") });
}
function TermsBlock() {
  return /* @__PURE__ */ jsxs5("details", { id: "terms-block", style: { ...card, padding: "14px 18px" }, children: [
    /* @__PURE__ */ jsx5("summary", { style: { cursor: "pointer", fontWeight: 800, fontSize: 17 }, children: L("Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n & quy \u0111\u1ECBnh th\u1EDDi gian g\u1EEDi d\u1EF1 \xE1n (b\u1EA5m \u0111\u1EC3 xem)") }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsxs5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: [
        L("01 . X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG"),
        getLang() === "vi" && /* @__PURE__ */ jsxs5(Fragment3, { children: [
          /* @__PURE__ */ jsx5("br", {}),
          "(COPYRIGHT DECLARATION & TERMS)"
        ] })
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 0" }, children: L("B\u1EB1ng vi\u1EC7c \u0111i\u1EC1n v\xE0 g\u1EEDi B\u1EA3n Th\xF4ng Tin Ph\xE1t H\xE0nh n\xE0y, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 cam k\u1EBFt:") }),
      /* @__PURE__ */ jsxs5("div", { style: warn, children: [
        /* @__PURE__ */ jsx5("span", { style: { fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }, children: "\u26A0\uFE0F" }),
        /* @__PURE__ */ jsxs5("div", { style: { flex: "1 1 auto", minWidth: 0 }, children: [
          /* @__PURE__ */ jsx5("b", { children: L("QUY\u1EC0N S\u1EDE H\u1EEEU & T\xCDNH S\xC1NG T\u1EA0O") }),
          /* @__PURE__ */ jsx5("p", { style: sec, children: L("Cam k\u1EBFt t\xE1c ph\u1EA9m g\u1EEDi ph\xE1t h\xE0nh l\xE0 t\xE1c ph\u1EA9m nguy\xEAn b\u1EA3n, t\u1EF1 s\xE1ng t\u1EA1o, kh\xF4ng sao ch\xE9p/nh\xE1i l\u1EA1i v\xE0 tu\xE2n th\u1EE7 \u0111\xFAng Lu\u1EADt S\u1EDF h\u1EEFu tr\xED tu\u1EC7.") }),
          /* @__PURE__ */ jsxs5("p", { style: { margin: "0 0 6px" }, children: [
            /* @__PURE__ */ jsx5("b", { children: L("\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%:") }),
            /* @__PURE__ */ jsx5("br", {}),
            L("\u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:")
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Master Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Performing Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Publishing Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)") })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs5("div", { style: warn, children: [
        /* @__PURE__ */ jsx5("span", { style: { fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }, children: "\u26A0\uFE0F" }),
        /* @__PURE__ */ jsxs5("div", { style: { flex: "1 1 auto", minWidth: 0 }, children: [
          /* @__PURE__ */ jsx5("b", { children: L("CAM K\u1EBET CH\u1ED0NG GIAN L\u1EACN & TR\xC1CH NHI\u1EC6M PH\xC1P L\xDD") }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 8 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsx5("span", { children: L("Nghi\xEAm c\u1EA5m m\u1ECDi h\xE0nh vi khai b\xE1o gi\u1EA3 m\u1EA1o, gian l\u1EADn ho\u1EB7c cung c\u1EA5p th\xF4ng tin/t\xE0i li\u1EC7u sai s\u1EF1 th\u1EADt.") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 6 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsxs5("span", { children: [
              L("Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin:"),
              " ",
              /* @__PURE__ */ jsx5("b", { children: L("Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan") }),
              "."
            ] })
          ] }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 6 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsxs5("span", { children: [
              L("B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n"),
              " ",
              /* @__PURE__ */ jsx5("b", { children: L("ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu") }),
              " ",
              L("\u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.")
            ] })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsxs5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: [
        L("02 . QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N"),
        getLang() === "vi" && /* @__PURE__ */ jsxs5(Fragment3, { children: [
          /* @__PURE__ */ jsx5("br", {}),
          "(DEADLINE SEEDING & RELEASE)"
        ] })
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 12px" }, children: L("\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 vui l\xF2ng l\u01B0u \xFD c\xE1c m\u1ED1c th\u1EDDi gian sau:") }),
      PROJECTS.map((p) => /* @__PURE__ */ jsxs5("div", { style: { background: "#f3f3f3", borderRadius: 12, padding: "12px 14px", marginBottom: 8 }, children: [
        /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: p.name }),
        /* @__PURE__ */ jsxs5("div", { style: { marginTop: 4 }, children: [
          /* @__PURE__ */ jsxs5("span", { style: hintS, children: [
            L("Th\u1EDDi gian g\u1EEDi t\u1ED1i thi\u1EC3u:"),
            " "
          ] }),
          /* @__PURE__ */ jsx5("b", { children: p.min })
        ] }),
        /* @__PURE__ */ jsxs5("div", { style: { marginTop: 4, whiteSpace: "pre-line" }, children: [
          /* @__PURE__ */ jsxs5("span", { style: hintS, children: [
            L("M\u1EE5c \u0111\xEDch:"),
            " "
          ] }),
          p.why
        ] })
      ] }, p.name))
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsx5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: L("03 . QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI") }),
      /* @__PURE__ */ jsx5(AiPolicyBody, {})
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsx5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: L("04 . QUY \u0110\u1ECANH COVER, SOUNDALIKE & HIDDEN RECORDING") }),
      /* @__PURE__ */ jsx5(CoverPolicyBody, {})
    ] })
  ] });
}
function ProductCard({ f, setF }) {
  const [tipFor, setTipFor] = useState3(null);
  const isMulti = f.release_type === "EP" || f.release_type === "Album";
  const minT = f.release_type === "Album" ? 6 : f.release_type === "EP" ? 4 : 2;
  const base = Array.isArray(f.tracks) && f.tracks.length ? f.tracks.map((t) => typeof t === "string" ? { title: t } : t) : [];
  const tracks = base.length >= minT ? base : [...base, ...Array.from({ length: minT - base.length }, () => ({ title: "" }))];
  useEffect2(() => {
    if (isMulti && base.length < minT) setF((o) => ({ ...o, tracks }));
  }, [isMulti, minT]);
  const setTrack = (i, v) => setF((o) => ({ ...o, tracks: tracks.map((t, x) => x === i ? { ...t, title: v } : t) }));
  const addTrack = () => setF((o) => ({ ...o, tracks: [...tracks, { title: "" }].slice(0, 40) }));
  const delTrack = (i) => setF((o) => ({ ...o, tracks: tracks.filter((_, x) => x !== i) }));
  return /* @__PURE__ */ jsx5(Fragment3, { children: /* @__PURE__ */ jsxs5("div", { style: card, children: [
    /* @__PURE__ */ jsx5("h2", { style: { margin: "0 0 12px", fontSize: 21 }, children: L("S\u1EA3n ph\u1EA9m") }),
    /* @__PURE__ */ jsx5(Field, { label: L("Label / H\xE3ng \u0111\u0129a *"), hint: L("(ghi t\xEAn h\xE3ng \u0111\u0129a, ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)"), children: /* @__PURE__ */ jsx5(LabelPick, { value: f.label, onChange: (v) => setF((o) => ({ ...o, label: v })) }) }),
    /* @__PURE__ */ jsx5("label", { style: { display: "block", fontWeight: 700, fontSize: 14, margin: "14px 0 6px" }, children: L("Lo\u1EA1i h\xECnh / Type *") }),
    /* @__PURE__ */ jsx5("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: RELEASE_TYPES.map((t) => {
      const on = f.release_type === t.key;
      return /* @__PURE__ */ jsxs5("label", { onMouseEnter: () => setTipFor(t.key), onMouseLeave: () => setTipFor(null), style: { position: "relative", flex: "1 1 100px", display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "#fff", border: `1px solid ${on ? OR4 : BORDER}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 15 }, children: [
        /* @__PURE__ */ jsx5("input", { type: "radio", name: "release_type", checked: on, onChange: () => setF((o) => ({ ...o, release_type: t.key })), style: { width: 20, height: 20, accentColor: OR4 } }),
        t.label,
        tipFor === t.key && (t.key === "EP" || t.key === "Album") && /* @__PURE__ */ jsx5("span", { role: "tooltip", style: { position: "absolute", zIndex: 6, left: 0, top: "100%", marginTop: 6, width: 340, maxWidth: "80vw", whiteSpace: "pre-line", background: "#222", color: "#fff", fontSize: 13, lineHeight: 1.5, fontWeight: 500, borderRadius: 10, padding: "10px 12px", boxShadow: "0 4px 14px rgba(0,0,0,.25)", pointerEvents: "none" }, children: typeRule() })
      ] }, t.key);
    }) }),
    /* @__PURE__ */ jsx5("div", { style: { ...hintS, marginTop: 8 }, children: /* @__PURE__ */ jsx5("a", { href: SPOTIFY_GUIDE_URL, target: "_blank", rel: "noreferrer", style: { color: OR_DK4, fontWeight: 700 }, children: L("H\u01B0\u1EDBng d\u1EABn nh\u1EADp metadata theo SPOTIFY") }) }),
    isMulti && /* @__PURE__ */ jsxs5("div", { style: { marginTop: 16 }, children: [
      /* @__PURE__ */ jsxs5("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 4 }, children: [
        "Tracklist ",
        f.release_type,
        " ",
        /* @__PURE__ */ jsxs5("span", { style: hintS, children: [
          L("(\xEDt nh\u1EA5t"),
          " ",
          minT,
          " ",
          L("track \u2014 th\xEAm \u0111\u01B0\u1EE3c n\u1EBFu nhi\u1EC1u h\u01A1n; ghi \u0111\xFAng th\u1EE9 t\u1EF1 ph\xE1t h\xE0nh)")
        ] })
      ] }),
      tracks.map((t, i) => /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 }, children: [
        /* @__PURE__ */ jsx5("span", { style: { flex: "0 0 28px", color: OR_DK4, fontWeight: 800, textAlign: "right" }, children: i + 1 }),
        /* @__PURE__ */ jsx5("input", { style: { ...inp, flex: "1 1 auto", width: "auto" }, placeholder: L("T\xEAn track {0}", i + 1), value: t.title || "", maxLength: 200, onChange: (e) => setTrack(i, e.target.value) }),
        tracks.length > minT && /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => delTrack(i), "aria-label": L("Xo\xE1 track {0}", i + 1), style: { flex: "0 0 auto", width: 40, height: 40, borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", color: "#a01818", fontWeight: 800 }, children: "\u2715" })
      ] }, i)),
      /* @__PURE__ */ jsx5("button", { type: "button", onClick: addTrack, style: { marginTop: 10, padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR4}`, background: "#fff", color: OR_DK4, fontWeight: 800, cursor: "pointer" }, children: L("+ Th\xEAm track") })
    ] })
  ] }) });
}
function ReleaseIntroStep({ f, setF, onNext, err, demo, openAi = 0 }) {
  const [aiOpen, setAiOpen] = useState3(false);
  const [aiFull, setAiFull] = useState3(false);
  useEffect2(() => {
    if (openAi > 0) {
      setAiOpen(true);
      setAiFull(true);
    }
  }, [openAi]);
  return /* @__PURE__ */ jsxs5(Fragment3, { children: [
    aiOpen && /* @__PURE__ */ jsx5("div", { role: "dialog", "aria-modal": "true", onClick: () => {
      setAiOpen(false);
      setAiFull(false);
    }, style: { position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, children: /* @__PURE__ */ jsxs5("div", { onClick: (e) => e.stopPropagation(), style: { background: "#fff", borderRadius: 16, padding: "20px 18px", maxWidth: 560, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.35)" }, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontSize: 28, lineHeight: 1 }, children: "\u26A0\uFE0F" }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "10px 0 8px", fontSize: 16, fontWeight: 700, lineHeight: 1.45 }, children: L("\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT s\u1EBD t\u1EEB ch\u1ED1i c\xE1c t\xE1c ph\u1EA9m \u0111\u01B0\u1EE3c l\xE0m ho\xE0n to\xE0n b\u1EB1ng AI c\u1EA3 ph\u1EA7n vocal v\xE0 beat.") }),
      /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => setAiFull((v) => !v), style: { background: "none", border: "none", padding: 0, color: OR_DK4, textDecoration: "underline", fontSize: 13, cursor: "pointer", textAlign: "left" }, children: aiFull ? L("Thu g\u1ECDn") : L("Xem th\xEAm c\xE1c quy \u0111\u1ECBnh v\u1EC1 ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng A.I c\u1EE7a VIEENT") }),
      aiFull && /* @__PURE__ */ jsxs5("div", { style: { marginTop: 10, borderTop: "1px solid #eee", paddingTop: 6 }, children: [
        /* @__PURE__ */ jsx5("h3", { style: { margin: "6px 0 0", fontSize: 16 }, children: L("QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI") }),
        /* @__PURE__ */ jsx5(AiPolicyBody, {})
      ] }),
      /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => {
          setAiOpen(false);
          setAiFull(false);
          onNext();
        }, style: { flex: "1 1 200px", padding: "14px", background: OR4, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer" }, children: L("T\xF4i \u0111\xE3 hi\u1EC3u, ti\u1EBFp t\u1EE5c") }),
        /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => {
          setAiOpen(false);
          setAiFull(false);
        }, style: { flex: "0 1 120px", padding: "14px", background: "#fff", color: "#333", border: "1px solid #ccc", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer" }, children: L("Quay l\u1EA1i") })
      ] })
    ] }) }),
    /* @__PURE__ */ jsx5("span", { style: { background: OR4, color: "#fff", fontWeight: 800, padding: "8px 18px", borderRadius: 20, fontSize: 14, display: "inline-block", marginTop: 12 }, children: L("TH\xD4NG TIN PH\xC1T H\xC0NH") }),
    /* @__PURE__ */ jsx5("h1", { style: { fontSize: 34, margin: "14px 0 14px", lineHeight: 1.15, color: OR4 }, children: L("TH\xD4NG TIN PH\xC1T H\xC0NH") }),
    /* @__PURE__ */ jsx5(ProductCard, { f, setF }),
    err && /* @__PURE__ */ jsx5("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 }, children: err }),
    /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => setAiOpen(true), style: { width: "100%", padding: "16px", background: OR4, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }, children: L("Ti\u1EBFp t\u1EE5c \u2192") })
  ] });
}

// lib/useLang.js
import { useEffect as useEffect3, useState as useState4, useSyncExternalStore } from "react";
import { jsx as jsx6, jsxs as jsxs6 } from "react/jsx-runtime";
function useLang(enabled = true) {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  useEffect3(() => {
    if (!enabled) return;
    let q = "";
    try {
      q = new URLSearchParams(window.location.search).get("lang") || "";
    } catch (e) {
    }
    if (LANGS.includes(q)) {
      setLang(q);
      return;
    }
    try {
      const s = localStorage.getItem(KEY);
      if (LANGS.includes(s)) setLang(s, false);
    } catch (e) {
    }
  }, [enabled]);
  useEffect3(() => () => {
    resetLang();
  }, []);
  return enabled ? lang : "vi";
}
var OPTS = [["vi", "Ti\u1EBFng Vi\u1EC7t"], ["bi", "Song ng\u1EEF \xB7 Bilingual"], ["en", "English"]];
function LangSwitch() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  const [open, setOpen] = useState4(false);
  const now = OPTS.find((o) => o[0] === lang) || OPTS[0];
  return /* @__PURE__ */ jsxs6("div", { style: { position: "fixed", top: 10, right: 10, zIndex: 60, fontFamily: "inherit" }, children: [
    /* @__PURE__ */ jsxs6("button", { type: "button", "aria-haspopup": "menu", "aria-expanded": open, onClick: () => setOpen((o) => !o), style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 999, border: "1px solid #ddd", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.12)", fontSize: 14, fontWeight: 700, cursor: "pointer", color: "#222" }, children: [
      /* @__PURE__ */ jsx6("span", { "aria-hidden": "true", children: "\u{1F310}" }),
      lang === "bi" ? "VI \xB7 EN" : now[1],
      /* @__PURE__ */ jsx6("span", { "aria-hidden": "true", style: { fontSize: 11 }, children: "\u25BE" })
    ] }),
    open && /* @__PURE__ */ jsx6("div", { role: "menu", style: { marginTop: 6, background: "#fff", border: "1px solid #ddd", borderRadius: 14, boxShadow: "0 6px 20px rgba(0,0,0,.18)", overflow: "hidden", minWidth: 200 }, children: OPTS.map(([k, lb]) => /* @__PURE__ */ jsxs6("button", { type: "button", role: "menuitemradio", "aria-checked": lang === k, onClick: () => {
      setLang(k);
      setOpen(false);
    }, style: { display: "block", width: "100%", textAlign: "left", padding: "11px 14px", border: 0, borderBottom: "1px solid #f0f0f0", background: lang === k ? "#fff1e6" : "#fff", fontWeight: lang === k ? 800 : 500, fontSize: 14, cursor: "pointer", color: "#222" }, children: [
      lang === k ? "\u2713 " : "",
      lb
    ] }, k)) })
  ] });
}

// lib/PhaiSinhPickers.js
import { useEffect as useEffect4, useRef as useRef2, useState as useState5 } from "react";
import { jsx as jsx7, jsxs as jsxs7 } from "react/jsx-runtime";
var ROLE_OWNER = "Label owner";
var ROLE_TEAM = "Label team";
var opt = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px solid ${on ? OR4 : "#ddd"}`, background: on ? "rgba(242,106,15,.08)" : "#fff", borderRadius: 10, cursor: "pointer", fontWeight: 600, fontSize: 14, marginBottom: 6 });
function RolePicker({ value, onChange }) {
  const [other, setOther] = useState5(false);
  const kind = value === ROLE_OWNER ? "owner" : value === ROLE_TEAM ? "team" : other || value ? "other" : "";
  const row = (k, label, sub, v) => /* @__PURE__ */ jsxs7("label", { style: opt(kind === k), children: [
    /* @__PURE__ */ jsx7("input", { type: "radio", name: "ps-role", checked: kind === k, onChange: () => {
      setOther(k === "other");
      onChange(v);
    }, style: { width: 18, height: 18, accentColor: OR4, flex: "none" } }),
    /* @__PURE__ */ jsxs7("span", { children: [
      label,
      sub && /* @__PURE__ */ jsx7("span", { style: { ...hintS, display: "block" }, children: sub })
    ] })
  ] }, k);
  return /* @__PURE__ */ jsxs7(Field, { label: L("Vai tr\xF2 c\u1EE7a b\u1EA1n *"), children: [
    row("owner", "Label owner", L("Ch\u1EE7 s\u1EDF h\u1EEFu label"), ROLE_OWNER),
    row("team", "Label team", L("\u0110\u1ED9i ng\u0169 \u0111\u1EA1i di\u1EC7n label"), ROLE_TEAM),
    row("other", L("Kh\xE1c"), "", kind === "other" && value !== ROLE_OWNER && value !== ROLE_TEAM ? value : ""),
    kind === "other" && /* @__PURE__ */ jsx7("input", { style: inp, value: value === ROLE_OWNER || value === ROLE_TEAM ? "" : value, maxLength: 120, placeholder: L("Ghi r\xF5 vai tr\xF2 c\u1EE7a b\u1EA1n"), onChange: (e) => onChange(e.target.value) })
  ] });
}

// lib/RightsFormPage.js
import { Fragment as Fragment4, jsx as jsx8, jsxs as jsxs8 } from "react/jsx-runtime";
var OR5 = "#f26a0f";
var OR_DK5 = "#c2410c";
var BORDER2 = "#f5d9c3";
var card2 = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
var optBox2 = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px 12px 14px", background: "#fff", border: `1px solid ${on ? OR5 : BORDER2}`, borderRadius: 12, cursor: "pointer", flex: "1 1 200px", minWidth: 0, maxWidth: "100%", boxSizing: "border-box", fontWeight: 700, fontSize: 15 });
function Num2({ n, title }) {
  return /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }, children: [
    /* @__PURE__ */ jsx8("span", { style: { width: 40, height: 40, borderRadius: 20, background: "#fdeadd", color: OR_DK5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }, children: n }),
    /* @__PURE__ */ jsx8("h2", { style: { margin: 0, fontSize: 21 }, children: title })
  ] });
}
var HELP = {
  get song_title() {
    return L("T\xEAn ch\xEDnh th\u1EE9c c\u1EE7a ca kh\xFAc, \u0111\xFAng nh\u01B0 s\u1EBD hi\u1EC3n th\u1ECB khi ph\xE1t h\xE0nh.");
  },
  get composer() {
    return L("Nh\u1EADp t\xEAn th\u1EADt c\u1EE7a ng\u01B0\u1EDDi s\xE1ng t\xE1c. Nhi\u1EC1u ng\u01B0\u1EDDi: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.");
  },
  get performer() {
    return L("Ca s\u0129 / ngh\u1EC7 s\u0129 tr\xECnh b\xE0y ch\xEDnh tr\xEAn b\u1EA3n ghi.");
  },
  get producer() {
    return L("Ng\u01B0\u1EDDi s\u1EA3n xu\u1EA5t \xE2m nh\u1EA1c (h\xF2a \xE2m ph\u1ED1i kh\xED) c\u1EE7a b\u1EA3n ghi.");
  },
  get mixer() {
    return L("Ng\u01B0\u1EDDi mix b\u1EA3n ghi.");
  }
};
var RIGHT_HELP = {
  get master() {
    return L("Quy\u1EC1n c\u1EE7a nh\xE0 s\u1EA3n xu\u1EA5t b\u1EA3n ghi \xE2m: quy\u1EC1n \u0111\u1ED1i v\u1EDBi ch\xEDnh b\u1EA3n thu \xE2m (file master) \u2014 ai b\u1ECF v\u1ED1n / s\u1EDF h\u1EEFu b\u1EA3n thu. Quy\u1EBFt \u0111\u1ECBnh vi\u1EC7c ph\xE1t h\xE0nh, ph\xE2n ph\u1ED1i, \u0111\u0103ng t\u1EA3i b\u1EA3n ghi l\xEAn c\xE1c n\u1EC1n t\u1EA3ng.");
  },
  get performing() {
    return L("Quy\u1EC1n c\u1EE7a ng\u01B0\u1EDDi bi\u1EC3u di\u1EC5n (ca s\u0129, nh\u1EA1c c\xF4ng): quy\u1EC1n \u0111\u1ED1i v\u1EDBi ph\u1EA7n tr\xECnh di\u1EC5n c\xF3 trong b\u1EA3n ghi \u2014 \u0111\u01B0\u1EE3c n\xEAu t\xEAn, b\u1EA3o v\u1EC7 s\u1EF1 to\xE0n v\u1EB9n c\u1EE7a ph\u1EA7n bi\u1EC3u di\u1EC5n, v\xE0 cho ph\xE9p / nh\u1EADn th\xF9 lao khi b\u1EA3n ghi \u0111\u01B0\u1EE3c khai th\xE1c.");
  },
  get publishing() {
    return L("Quy\u1EC1n t\xE1c gi\u1EA3 (nh\u1EA1c v\xE0 l\u1EDDi): quy\u1EC1n c\u1EE7a nh\u1EA1c s\u0129 / nh\xE0 xu\u1EA5t b\u1EA3n \xE2m nh\u1EA1c \u0111\u1ED1i v\u1EDBi ch\xEDnh t\xE1c ph\u1EA9m \xE2m nh\u1EA1c \u2014 cho ph\xE9p sao ch\xE9p, ph\xE1t h\xE0nh, bi\u1EC3u di\u1EC5n, \u0111\u01B0a l\xEAn m\u1EA1ng b\u1EA3n nh\u1EA1c / l\u1EDDi c\u1EE7a ca kh\xFAc.");
  }
};
var HOW_HELP = () => [
  [L("S\u1EDF h\u1EEFu"), L("B\u1EA1n (ho\u1EB7c c\xF4ng ty b\u1EA1n) l\xE0 ch\u1EE7 c\u1EE7a quy\u1EC1n \u0111\xF3.")],
  [L("\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p"), L("Quy\u1EC1n thu\u1ED9c ng\u01B0\u1EDDi kh\xE1c, nh\u01B0ng h\u1ECD \u0111\xE3 cho ph\xE9p b\u1EA1n ph\xE1t h\xE0nh \u2014 c\u1EA7n g\u1EEDi k\xE8m x\xE1c nh\u1EADn (tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng).")]
];
function Check({ on, onChange, label, sub, fit: fit2 }) {
  return /* @__PURE__ */ jsxs8("label", { style: fit2 ? { ...optBox2(on), flex: "1 1 max-content" } : optBox2(on), children: [
    /* @__PURE__ */ jsx8("input", { type: "checkbox", checked: on, onChange: (e) => onChange(e.target.checked), style: { width: 20, height: 20, accentColor: OR5, flexShrink: 0 } }),
    /* @__PURE__ */ jsxs8("span", { style: { minWidth: 0, overflowWrap: "anywhere" }, children: [
      label,
      sub && /* @__PURE__ */ jsx8("span", { style: { display: "block", fontWeight: 400, fontSize: 13, color: "#666" }, children: sub })
    ] })
  ] });
}
var trackRightsUsed = (t) => {
  const r = t.rights || {};
  return !!(String(t.rights_note || "").trim() || r.platforms || r.term || r.proof || RIGHTS.some((x) => r.owned?.[x.key] || r.licensed?.[x.key]));
};
function TrackRights({ n, t, upd, input, help }) {
  const r = t.rights || {};
  const setR = (patch) => upd({ rights: { ...r, ...patch } });
  const setRt = (grp, key, on) => {
    const other = grp === "owned" ? "licensed" : "owned";
    setR({ [grp]: { ...r[grp] || {}, [key]: on }, [other]: on ? { ...r[other] || {}, [key]: false } : r[other] || {} });
  };
  const used = trackRightsUsed(t);
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  const h = { fontWeight: 700, margin: "12px 0 8px", fontSize: 14 };
  return /* @__PURE__ */ jsxs8("details", { style: { border: `1px solid ${used ? OR5 : "#ececec"}`, borderRadius: 14, padding: "10px 12px", marginTop: 10, background: "#fff" }, children: [
    /* @__PURE__ */ jsxs8("summary", { style: { cursor: "pointer", fontWeight: 700, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }, children: [
      /* @__PURE__ */ jsxs8("span", { children: [
        n,
        ". ",
        t.title
      ] }),
      /* @__PURE__ */ jsx8("span", { style: { fontWeight: 600, fontSize: 12.5, color: used ? OR_DK5 : "#777" }, children: used ? L("\u25CF \u0111\xE3 ghi ri\xEAng") : L("gi\u1ED1ng ph\u1EA7n chung") }),
      /* @__PURE__ */ jsx8(InfoTip, { text: L("M\u1EDF ra \u0111\u1EC3 \u0111i\u1EC1n quy\u1EC1n ri\xEAng cho track n\xE0y n\u1EBFu kh\xE1c ph\u1EA7n x\xE1c nh\u1EADn chung (quy\u1EC1n s\u1EDF h\u1EEFu / c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng, th\u1EDDi h\u1EA1n). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC kh\xF4ng c\u1EA7n m\u1EDF.") })
    ] }),
    /* @__PURE__ */ jsxs8("div", { style: { background: "#fdf1e8", border: `1px solid ${BORDER2}`, borderRadius: 14, padding: 12, marginTop: 10 }, children: [
      /* @__PURE__ */ jsx8("div", { style: { ...h, marginTop: 0 }, children: L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:") }),
      /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((x) => /* @__PURE__ */ jsx8(Check, { on: !!r.owned?.[x.key], onChange: (on) => setRt("owned", x.key, on), label: x.vi, sub: rsub(x) }, x.key)) }),
      /* @__PURE__ */ jsx8("div", { style: h, children: L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:") }),
      /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((x) => /* @__PURE__ */ jsx8(Check, { on: !!r.licensed?.[x.key], onChange: (on) => setRt("licensed", x.key, on), label: x.vi, sub: rsub(x) }, x.key)) }),
      anyLic && /* @__PURE__ */ jsxs8("div", { children: [
        /* @__PURE__ */ jsx8("label", { style: h, children: L("Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3):") }),
        /* @__PURE__ */ jsx8("textarea", { style: { ...input, minHeight: 56 }, value: r.proof || "", maxLength: 500, onChange: (e) => setR({ proof: e.target.value }) }),
        /* @__PURE__ */ jsx8(LinkChips, { text: r.proof })
      ] }),
      /* @__PURE__ */ jsx8("div", { style: h, children: L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:") }),
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx8(Check, { fit: true, on: r.platforms === "all", onChange: (on) => setR({ platforms: on ? "all" : "" }), label: L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng") }),
        /* @__PURE__ */ jsx8(Check, { fit: true, on: r.platforms === "some", onChange: (on) => setR({ platforms: on ? "some" : "" }), label: L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn") })
      ] }),
      r.platforms === "some" && /* @__PURE__ */ jsx8("input", { style: { ...input, marginTop: 8 }, placeholder: L("N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)"), value: r.platforms_note || "", maxLength: 300, onChange: (e) => setR({ platforms_note: e.target.value }) }),
      /* @__PURE__ */ jsx8("div", { style: h, children: L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:") }),
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx8(Check, { fit: true, on: r.term === "perpetual", onChange: (on) => setR({ term: on ? "perpetual" : "" }), label: L("V\u0129nh vi\u1EC5n") }),
        /* @__PURE__ */ jsx8(Check, { fit: true, on: r.term === "limited", onChange: (on) => setR({ term: on ? "limited" : "" }), label: L("C\xF3 th\u1EDDi h\u1EA1n") })
      ] }),
      r.term === "limited" && /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }, children: [["term_from", L("T\u1EEB ng\xE0y")], ["term_to", L("\u0110\u1EBFn ng\xE0y")]].map(([k, lab2]) => /* @__PURE__ */ jsxs8("label", { style: { flex: "1 1 160px", fontSize: 13, fontWeight: 700 }, children: [
        lab2,
        ":",
        /* @__PURE__ */ jsx8("input", { type: "date", value: r[k] || "", min: k === "term_to" ? r.term_from || void 0 : void 0, onChange: (e) => setR({ [k]: e.target.value }), style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" } })
      ] }, k)) }),
      /* @__PURE__ */ jsx8("div", { style: h, children: L("Ghi ch\xFA th\xEAm cho track n\xE0y:") }),
      /* @__PURE__ */ jsx8("textarea", { style: { ...input, minHeight: 56 }, value: t.rights_note || "", maxLength: 600, placeholder: L("vd: beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027"), onChange: (e) => upd({ rights_note: e.target.value }) }),
      /* @__PURE__ */ jsx8(LinkChips, { text: t.rights_note })
    ] })
  ] });
}
var openTerms = (e) => {
  const el = document.getElementById("terms-block");
  if (el) {
    e.preventDefault();
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
};
var SHOW_RIGHT_EXPIRY = false;
function RightsFormPage(props) {
  useLang(!!props.demo);
  return /* @__PURE__ */ jsxs8(Fragment4, { children: [
    props.demo && /* @__PURE__ */ jsx8(LangSwitch, {}),
    /* @__PURE__ */ jsx8(RightsFormPageInner, { ...props })
  ] });
}
function RightsFormPageInner({ token = "", withInfo = false, demo = false }) {
  const infoOn = !!withInfo;
  const [info, setInfo] = useState6(EMPTY);
  useEffect5(() => {
    if (!(demo && !token && withInfo)) return;
    const c = getCarry();
    if (c) setInfo((o) => ({ ...o, label: o.label || c.label || "", sender_name: o.sender_name || c.sender_name || "", sender_role: o.sender_role || c.sender_role || "", contact_email: o.contact_email || c.contact_email || "" }));
  }, []);
  const [aiPolicyOpen, setAiPolicyOpen] = useState6(0);
  const [step, setStep] = useState6(withInfo ? 0 : 1);
  const [introErr, setIntroErr] = useState6("");
  const [genreOpts, setGenreOpts] = useState6([]);
  const [savedInfoStatus, setSavedInfoStatus] = useState6("");
  const [inboxKey, setInboxKey] = useState6("");
  useEffect5(() => {
    try {
      const a = new Uint8Array(12);
      crypto.getRandomValues(a);
      setInboxKey(Array.from(a, (x) => x.toString(16).padStart(2, "0")).join(""));
    } catch (e) {
    }
  }, []);
  const [infoOut, setInfoOut] = useState6({ status: "idle", pdfUrl: "", docs: null, msg: "" });
  const [help, setHelp] = useState6(false);
  const [picked, setPicked] = useState6({ title: "", token: "" });
  const [state, setState] = useState6(token ? "loading" : "ready");
  const [f, setF] = useState6({ song_title: "", composer: "", performer: "", producer: "", mixer: "", owned: {}, licensed: {}, licensed_until: {}, contact_email: "", term_from: "", term_to: "", holder_name: "", holder_email: "", proof: "", proof_image: "", platforms: "", platforms_note: "", term: "", term_note: "", signer_name: "" });
  const [err, setErr] = useState6("");
  const [errList, setErrList] = useState6([]);
  const langNow = getLang();
  useEffect5(() => {
    setErrList([]);
    setIntroErr("");
    setErr("");
  }, [langNow]);
  const errMarks = useRef3([]);
  const ERR_ID = { meta: "sec-meta", tracks: "sec-tracks", rights: "sec-rights", holder: "sec-rights", platforms: "e-platforms", term: "e-term", extra: "sec-extra", time: "sec-time", files: "sec-files", promo: "sec-promo", package: "sec-package", sender: "sec-sender", reason: "e-reason", consent: "ck-consent", truth: "ck-truth", terms: "ck-terms", ai: "ck-ai", ai_tagging: "e-ai-tag" };
  const clearErrMarks = () => {
    errMarks.current.forEach((el) => {
      el.style.outline = "";
      el.style.outlineOffset = "";
    });
    errMarks.current = [];
  };
  const errTarget = (key, target) => {
    const own = target ? document.getElementById(target) : null;
    if (own) return own;
    const el = document.getElementById(ERR_ID[key] || "");
    if (!el) return null;
    return /^sec-/.test(ERR_ID[key]) ? el.parentElement || el : el;
  };
  const markErrs = (list) => {
    clearErrMarks();
    list.forEach(({ key, target }) => {
      const box = errTarget(key, target);
      if (!box || errMarks.current.includes(box)) return;
      box.style.outline = "2px solid #d12a1c";
      box.style.outlineOffset = "3px";
      errMarks.current.push(box);
    });
  };
  const [dup, setDup] = useState6(null);
  const [dupMode, setDupMode] = useState6("");
  const [dd, setDd] = useState6({ email: "", reason: "", challenge: "", code: "", msg: "", busy: false, copyMsg: "" });
  const [unlock, setUnlock] = useState6(null);
  const [changeReason, setChangeReason] = useState6("");
  const [busy, setBusy] = useState6(false);
  const [stage, setStage] = useState6("");
  const [consent, setConsent] = useState6(false);
  const tokens = useRef3({ vt: "", st: "" });
  const [agreeTruth, setAgreeTruth] = useState6(false);
  const [agreeTerms, setAgreeTerms] = useState6(false);
  const clientInfo = () => {
    try {
      return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: navigator.language, screen: `${screen.width}x${screen.height}`, platform: navigator.userAgentData?.platform || navigator.platform || "" };
    } catch (e) {
      return {};
    }
  };
  useEffect5(() => {
    try {
      ["400", "600", "700", "800"].forEach((w) => document.fonts.load(`${w} 24px ${getComputedStyle(document.body).fontFamily}`, "Khai b\xE1o b\u1EA3n quy\u1EC1n"));
    } catch (e) {
    }
    if (!token) fetch("/api/rights-declaration?q=_warm").catch(() => {
    });
    fetch("/api/rights-declaration?view=1", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (j?.vt) tokens.current.vt = j.vt;
    }).catch(() => {
    });
  }, [token]);
  const [result, setResult] = useState6(null);
  const hp = useRef3(null);
  useEffect5(() => {
    if (!token) return;
    fetch(`/api/rights-declaration?token=${encodeURIComponent(token)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j?.release) {
        setState("bad");
        return;
      }
      setF((p) => ({ ...p, song_title: j.release.title, performer: j.release.performer, composer: j.release.composer }));
      setState("ready");
    }).catch(() => setState("bad"));
  }, [token]);
  const multiRel = infoOn && (info.release_type === "EP" || info.release_type === "Album");
  const infoToken = token || (picked.token && picked.title === f.song_title ? picked.token : "");
  useEffect5(() => {
    if (!infoOn) return;
    if (!infoToken) {
      fetch("/api/release-info?genres=1", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
        if (j && Array.isArray(j.genres)) setGenreOpts(j.genres);
      }).catch(() => {
      });
      return;
    }
    fetch(`/api/release-info?token=${encodeURIComponent(infoToken)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j?.release) return;
      setInfo((cur2) => draftAppliedRef.current ? cur2 : { ...prefillInfo(j), ...j.saved ? {} : { lyricist: cur2.lyricist, genres: cur2.genres, lyrics: cur2.lyrics, project_kind: cur2.project_kind, release_time: cur2.release_time, preview_time: cur2.preview_time, tiktok_demo_date: cur2.tiktok_demo_date, profile_links: cur2.profile_links, release_date: cur2.release_date || prefillInfo(j).release_date } });
      setGenreOpts(Array.isArray(j.genres) ? j.genres : []);
      setSavedInfoStatus(j.saved ? String(j.saved.status || "submitted") : "");
    }).catch(() => {
    });
  }, [infoOn, infoToken]);
  const draftKey = `vieent_khaibao_draft_${token ? token.slice(0, 40) : "blank"}${demo ? "_demo" : ""}`;
  const restoredRef = useRef3(false);
  const draftAppliedRef = useRef3(false);
  const [draftNote, setDraftNote] = useState6(false);
  useEffect5(() => {
    if (state !== "ready" || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const d = JSON.parse(window.localStorage.getItem(draftKey) || "null");
      if (!d || !d.f || Date.now() - (d.at || 0) > 14 * 864e5) return;
      setF((p) => ({ ...p, ...d.f }));
      if (infoOn && d.info) setInfo((cur2) => ({ ...cur2, ...d.info }));
      if (d.picked && d.picked.title) setPicked(d.picked);
      if (infoOn && d.step === 1) setStep(1);
      draftAppliedRef.current = true;
      setDraftNote(true);
    } catch (e) {
    }
  }, [state, draftKey, infoOn]);
  useEffect5(() => {
    if (state !== "ready" || !restoredRef.current) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), f, info: infoOn ? info : null, step, picked }));
      } catch (e) {
      }
    }, 800);
    return () => clearTimeout(t);
  }, [state, draftKey, f, info, step, picked, infoOn]);
  const clearDraft = () => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch (e) {
    }
  };
  const reopenUrl = infoOn && infoToken ? `${typeof window !== "undefined" ? window.location.origin : ""}${demo ? "/newproject/" : "/khai-bao/"}${encodeURIComponent(infoToken)}/thong-tin` : "";
  const reopenBox = infoOn && savedInfoStatus && reopenUrl ? /* @__PURE__ */ jsxs8("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "12px 14px", margin: "10px 0", fontSize: 14 }, children: [
    /* @__PURE__ */ jsx8("b", { children: L("S\u1EA3n ph\u1EA9m n\xE0y \u0111\xE3 c\xF3 th\xF4ng tin ph\xE1t h\xE0nh \u0111\u01B0\u1EE3c g\u1EEDi.") }),
    " ",
    L("B\u1EA1n c\xF3 th\u1EC3 xem l\u1EA1i, s\u1EEDa v\xE0 t\u1EA3i th\xEAm file t\u1EA1i trang ri\xEAng."),
    /* @__PURE__ */ jsx8("div", { style: { marginTop: 8 }, children: /* @__PURE__ */ jsx8("a", { href: reopenUrl, style: { display: "inline-block", padding: "10px 14px", borderRadius: 10, background: OR5, color: "#fff", fontWeight: 800, textDecoration: "none" }, children: L("Xem / s\u1EEDa th\xF4ng tin \u0111\xE3 g\u1EEDi \u2192") }) })
  ] }) : null;
  const draftBox = draftNote ? /* @__PURE__ */ jsxs8("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", margin: "12px 0 0", fontSize: 14 }, children: [
    L("\u0110\xE3 kh\xF4i ph\u1EE5c b\u1EA3n nh\xE1p t\u1EEB l\u1EA7n \u0111i\u1EC1n tr\u01B0\u1EDBc tr\xEAn thi\u1EBFt b\u1ECB n\xE0y."),
    " ",
    /* @__PURE__ */ jsx8("button", { type: "button", onClick: () => {
      clearDraft();
      window.location.reload();
    }, style: { border: "none", background: "none", color: "#c2410c", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 }, children: L("B\u1EAFt \u0111\u1EA7u l\u1EA1i") })
  ] }) : null;
  const mergedInfo = (d) => ({ ...info, song_title: d.song_title, performer: d.performer, composer: d.composer, producer: d.producer, mixer: d.mixer, contact_email: d.contact_email });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  useEffect5(() => {
    setUnlock(null);
    setDupMode("");
    setDd((d) => ({ ...d, challenge: "", code: "", msg: "", copyMsg: "" }));
    const t = f.song_title.trim(), a = f.performer.trim();
    if (t.length < 2 || !a) {
      setDup(null);
      return;
    }
    let live = true;
    const h = setTimeout(() => {
      fetch(`/api/rights-declaration?check=1&title=${encodeURIComponent(t)}&artist=${encodeURIComponent(a)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
        if (live) setDup(j);
      }).catch(() => {
      });
    }, 600);
    return () => {
      live = false;
      clearTimeout(h);
    };
  }, [f.song_title, f.performer]);
  const locked = !!(dup?.declared && !unlock);
  async function dupCall(payload) {
    setDd((d) => ({ ...d, busy: true, msg: "" }));
    const { r, j } = await post2({ claim: dup.claim, ...payload });
    setDd((d) => ({ ...d, busy: false }));
    if (!r.ok) {
      setDd((d) => ({ ...d, msg: j.error ? LE(j.error) : LE("L\u1ED7i {0}", r.status) }));
      return null;
    }
    return j;
  }
  async function viewOld() {
    setDupMode("copy");
    const j = await dupCall({ action: "copy" });
    if (j) setDd((d) => ({ ...d, copyMsg: L("\u0110\xE3 g\u1EEDi m\u1ED9t b\u1EA3n sao ch\xE9p khai b\xE1o \u0111\u1EBFn h\xF2m th\u01B0 {0}. Vui l\xF2ng ki\u1EC3m tra h\xF2m th\u01B0 c\u1EE7a b\u1EA1n.", j.masked) }));
  }
  async function sendOldCode() {
    const j = await dupCall({ action: "old_code", typed_email: dd.email, reason: dd.reason });
    if (j) setDd((d) => ({ ...d, challenge: j.challenge, code: "" }));
  }
  async function verifyOld() {
    const j = await dupCall({ action: "old_verify", challenge: dd.challenge, code: dd.code.trim(), typed_email: dd.email, reason: dd.reason });
    if (j) {
      setUnlock({ replaceToken: j.replaceToken });
      setChangeReason(dd.reason);
    }
  }
  const setRight = (grp, key, on) => setF((p) => {
    const other = grp === "owned" ? "licensed" : "owned";
    return { ...p, [grp]: { ...p[grp], [key]: on }, [other]: on ? { ...p[other], [key]: false } : p[other] };
  });
  const post2 = async (payload) => {
    const r = await fetch("/api/rights-declaration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ website: hp.current?.value || "", ...payload }) });
    return { r, j: await r.json().catch(() => ({})) };
  };
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setErr("");
    setErrList([]);
    clearErrMarks();
    const senderName = String(info.sender_name || "").trim(), senderRole = String(info.sender_role || "").trim();
    if (locked) {
      setErr(LE("B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o \u2014 vui l\xF2ng ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o."));
      return;
    }
    const errs = [];
    const add = (key, msg, target) => {
      if (!errs.some((x) => x.msg === msg)) errs.push({ key, msg, ...target ? { target } : {} });
    };
    if (!senderName) add("sender", LE("Vui l\xF2ng nh\u1EADp T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin."));
    if (!senderRole) add("sender", LE("Vui l\xF2ng nh\u1EADp ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (vd: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129)."));
    const v = cleanDeclaration({ ...f, signer_name: senderName, signer_role: senderRole });
    if (!v.ok) (v.errors || [{ key: "meta", error: v.error }]).forEach((x) => add(x.key, x.error, x.target));
    if (unlock && changeReason.trim().length < 5) add("reason", LE("Vui l\xF2ng nh\u1EADp l\xFD do thay \u0111\u1ED5i (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1)."));
    if (infoOn && v.data) {
      const ci = cleanReleaseInfo(mergedInfo(v.data), { intro: true });
      if (!ci.ok) (ci.errors || [{ key: "meta", error: ci.error }]).forEach((x) => {
        if (x.key === "sender" && errs.some((e2) => e2.key === "sender" && /email/i.test(e2.msg))) return;
        add(x.key, x.error, x.target);
      });
    }
    if (!consent) add("consent", LE("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn th\xF4ng tin x\xE1c minh."));
    if (!agreeTruth) add("truth", LE("Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn cam k\u1EBFt th\xF4ng tin khai b\xE1o ch\xEDnh x\xE1c v\xE0 quy\u1EC1n s\u1EDF h\u1EEFu / \u1EE7y quy\u1EC1n."));
    if (!agreeTerms) add("terms", LE("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT."));
    if (errs.length) {
      setErrList(errs);
      if (errs[0].key === "intro") {
        setIntroErr(errs[0].msg);
        goStep(0);
        return;
      }
      const shown = errs.filter((x) => x.key !== "intro");
      markErrs(shown);
      setTimeout(() => {
        const t = errTarget(errs[0].key, errs[0].target);
        if (t) {
          t.style.scrollMarginTop = "90px";
          t.scrollIntoView({ behavior: "smooth", block: errs[0].target ? "center" : "start" });
          if (errs[0].target) {
            try {
              t.focus({ preventScroll: true });
            } catch (e2) {
            }
          }
        }
      }, 30);
      return;
    }
    if (infoOn && v.data) {
      if (isMediaKind(mergedInfo(v.data).project_kind) && restFilled(mergedInfo(v.data)) === 0 && !window.confirm(L("B\u1EA1n ch\u01B0a \u0111i\u1EC1n m\u1EE5c n\xE0o \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung. N\u1EBFu g\u1EEDi b\xE2y gi\u1EDD, b\u1EA1n s\u1EBD c\u1EA7n g\u1EEDi c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT sau. V\u1EABn g\u1EEDi?"))) {
        const t = document.getElementById("sec-promo");
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    setBusy(true);
    try {
      setStage(L("\u0110ang ghi nh\u1EADn\u2026"));
      const vr = await post2({ action: "attest", form: v.data, consent: true, agreements: { consent, truth: agreeTruth, terms: agreeTerms, ai_policy: agreeTerms, lang: getLang() }, client: clientInfo(), viewToken: tokens.current.vt });
      if (!vr.r.ok) {
        setErr(vr.j.error ? LE(vr.j.error) : LE("L\u1ED7i {0}", vr.r.status));
        setBusy(false);
        return;
      }
      setStage(L("\u0110ang t\u1EA1o file PDF\u2026"));
      const fam = getComputedStyle(document.body).fontFamily;
      const bytes = await buildRightsPdf({ ...v.data, release_date: info.release_date || "" }, null, fam, null);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      let infoPdf64 = "";
      if (infoOn) {
        try {
          const ib = await buildInfoPdf(infoBlocks({ ...mergedInfo(v.data), sender_name: senderName, sender_role: senderRole }));
          let s2 = "";
          for (let i = 0; i < ib.length; i += 32768) s2 += String.fromCharCode.apply(null, ib.subarray(i, i + 32768));
          infoPdf64 = btoa(s2);
        } catch (e2) {
        }
      }
      const pdfBlobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      setStage(L("\u0110ang l\u01B0u l\xEAn h\u1EC7 th\u1ED1ng & g\u1EEDi email\u2026 (v\xE0i gi\xE2y)"));
      const { r, j } = await post2({ token: token || (picked.token && picked.title === f.song_title ? picked.token : ""), form: v.data, pdfBase64: btoa(bin), ...infoPdf64 ? { infoPdfBase64: infoPdf64 } : {}, auditToken: vr.j.auditToken, ...infoOn ? { info: mergedInfo(v.data), infoDemo: !!demo, inboxKey } : {}, ...unlock ? { replaceToken: unlock.replaceToken, change_reason: changeReason.trim() } : {} });
      if (!r.ok) {
        setErr(j.error ? LE(j.error) : LE("L\u1ED7i {0}", r.status));
        setResult({ pdfBlobUrl, failed: true });
        setBusy(false);
        return;
      }
      setResult({ replaced: !!j.replaced, pdfBlobUrl, pdfSaved: j.pdfSaved, emailed: !!j.emailed, email: v.data.contact_email, signRequested: !!j.signRequested, holderMailed: j.holderMailed, holderEmail: v.data.holder_email });
      if (infoOn) {
        setInfoOut({ status: "working", pdfUrl: "", docs: null, msg: "" });
        if (infoToken) makeInfoDocs(infoToken, mergedInfo(v.data)).then(setInfoOut);
        else setInfoOut({ status: "unlinked", pdfUrl: "", docs: null, msg: "" });
      }
      clearDraft();
      setState("done");
      if (j.emailed) {
        setBusy(false);
        return;
      }
      const a = document.createElement("a");
      a.href = pdfBlobUrl;
      a.download = `Khai-bao-ban-quyen-${(v.data.song_title || "ca-khuc").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (ex) {
      setErr(LE("C\xF3 l\u1ED7i khi t\u1EA1o file PDF. Vui l\xF2ng th\u1EED l\u1EA1i."));
    }
    setBusy(false);
    setStage("");
  }
  const wrap3 = { minHeight: "100vh", background: "#fafafa", color: "#111", padding: "20px 16px 48px" };
  const inner = { maxWidth: 760, margin: "0 auto" };
  if (state === "loading") return /* @__PURE__ */ jsx8("div", { style: wrap3, children: /* @__PURE__ */ jsx8("div", { style: inner, children: L("\u0110ang t\u1EA3i\u2026") }) });
  if (state === "bad") return /* @__PURE__ */ jsx8("div", { style: wrap3, children: /* @__PURE__ */ jsxs8("div", { style: inner, children: [
    /* @__PURE__ */ jsx8("h1", { children: L("Link kh\xF4ng h\u1EE3p l\u1EC7") }),
    /* @__PURE__ */ jsx8("p", { children: L("Link n\xE0y kh\xF4ng \u0111\xFAng ho\u1EB7c \u0111\xE3 b\u1ECB thay \u0111\u1ED5i. Vui l\xF2ng xin l\u1EA1i link t\u1EEB VIEENT.") })
  ] }) });
  if (state === "done") return /* @__PURE__ */ jsx8("div", { style: wrap3, children: /* @__PURE__ */ jsx8("div", { style: inner, children: /* @__PURE__ */ jsxs8("div", { style: { ...card2, textAlign: "center" }, children: [
    /* @__PURE__ */ jsx8("div", { style: { fontSize: 44 }, children: "\u2705" }),
    /* @__PURE__ */ jsx8("h1", { style: { fontSize: 26 }, children: L("\u0110\xE3 g\u1EEDi khai b\xE1o") }),
    result?.replaced && /* @__PURE__ */ jsx8("p", { style: { fontWeight: 700 }, children: L("Khai b\xE1o m\u1EDBi \u0111\xE3 thay th\u1EBF khai b\xE1o c\u0169 c\u1EE7a b\xE0i h\xE1t (b\u1EA3n c\u0169 \u0111\u01B0\u1EE3c l\u01B0u l\u1EA1i \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).") }),
    /* @__PURE__ */ jsxs8("p", { children: [
      L("C\u1EA3m \u01A1n b\u1EA1n. B\u1ED9 ph\u1EADn AR c\u1EE7a VIEENT s\u1EBD ki\u1EC3m tra v\xE0 x\xE1c nh\u1EADn."),
      " ",
      result?.emailed ? L("B\u1EA3n khai b\xE1o (PDF) \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}.", result.email) : L("File PDF \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i xu\u1ED1ng thi\u1EBFt b\u1ECB c\u1EE7a b\u1EA1n."),
      result?.email && !result?.emailed ? L(" Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email, n\xEAn file \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i v\u1EC1 thi\u1EBFt b\u1ECB.") : ""
    ] }),
    /* @__PURE__ */ jsx8("p", { style: { fontSize: 14, color: "#9a3412", fontWeight: 600 }, children: L("\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha") }),
    result?.signRequested && /* @__PURE__ */ jsx8("p", { style: { fontWeight: 700, color: "#2b4a7a" }, children: result.holderMailed === false ? L("Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email x\xE1c nh\u1EADn t\u1EDBi {0} \u2014 AR s\u1EBD g\u1EEDi l\u1EA1i.", result.holderEmail) : L("\u0110\xE3 g\u1EEDi link x\xE1c nh\u1EADn t\u1EDBi {0}. Khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c AR x\xE1c nh\u1EADn sau khi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn.", result.holderEmail) }),
    /* @__PURE__ */ jsx8("a", { href: result?.pdfBlobUrl, download: "Khai-bao-ban-quyen.pdf", style: { color: OR_DK5, fontWeight: 700 }, children: L("T\u1EA3i l\u1EA1i file PDF") }),
    infoOn && infoOut.status === "unlinked" && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER2}`, borderRadius: 14, textAlign: "left", fontSize: 14 }, children: [
      /* @__PURE__ */ jsx8("b", { children: L("Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 \u0111\u01B0\u1EE3c ghi nh\u1EADn.") }),
      " ",
      L("VIEENT s\u1EBD li\xEAn k\u1EBFt v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EA1o h\u1ED3 s\u01A1 (PDF / Word) trong th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m.")
    ] }),
    infoOn && infoToken && infoOut.status !== "unlinked" && /* @__PURE__ */ jsx8("div", { style: { marginTop: 14 }, children: /* @__PURE__ */ jsx8(InfoDocsPanel, { token: infoToken, out: infoOut }) }),
    reopenUrl && infoOut.status !== "unlinked" && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER2}`, borderRadius: 14, textAlign: "left", fontSize: 14 }, children: [
      /* @__PURE__ */ jsx8("b", { children: L("Link \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin ph\xE1t h\xE0nh v\xE0 t\u1EA3i th\xEAm file") }),
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }, children: [
        /* @__PURE__ */ jsx8("input", { readOnly: true, value: reopenUrl, onFocus: (e) => e.target.select(), style: { flex: "1 1 220px", minWidth: 0, padding: "10px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 14 } }),
        /* @__PURE__ */ jsx8("button", { type: "button", onClick: () => {
          try {
            navigator.clipboard.writeText(reopenUrl);
          } catch (e) {
          }
        }, style: { padding: "10px 14px", borderRadius: 10, border: `1px solid ${OR5}`, background: "#fff", color: OR_DK5, fontWeight: 800, cursor: "pointer" }, children: "Copy link" })
      ] })
    ] }),
    !infoOn && process.env.NEXT_PUBLIC_RELEASE_INFO_STEP2 === "1" && (token || picked.token) && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 18, padding: "14px 16px", border: `1px solid ${BORDER2}`, borderRadius: 14, textAlign: "left" }, children: [
      /* @__PURE__ */ jsx8("b", { children: L("B\u01B0\u1EDBc 2 (ti\u1EBFp theo): Th\xF4ng tin ph\xE1t h\xE0nh") }),
      /* @__PURE__ */ jsx8("div", { style: { fontSize: 14, color: "#555", margin: "4px 0 10px" }, children: L("\u0110i\u1EC1n th\xEAm th\u1EC3 lo\u1EA1i, l\u1EDDi b\xE0i h\xE1t, ng\xE0y gi\u1EDD ph\xE1t h\xE0nh, t\u1EA3i file audio / artwork\u2026") }),
      /* @__PURE__ */ jsx8("a", { href: `${demo ? "/newproject/" : "/khai-bao/"}${encodeURIComponent(token || picked.token)}/thong-tin`, style: { display: "inline-block", padding: "11px 16px", borderRadius: 12, background: OR5, color: "#fff", fontWeight: 800, textDecoration: "none" }, children: L("Ti\u1EBFp t\u1EE5c b\u01B0\u1EDBc 2 \u2192") })
    ] }),
    result?.pdfSaved === false && /* @__PURE__ */ jsx8("p", { style: { fontSize: 13, color: "#888" }, children: L("L\u01B0u \xFD: b\u1EA3n PDF ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c l\xEAn h\u1EC7 th\u1ED1ng \u2014 vui l\xF2ng gi\u1EEF l\u1EA1i file v\u1EEBa t\u1EA3i v\xE0 g\u1EEDi cho AR n\u1EBFu \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u.") })
  ] }) }) });
  const goStep = (n) => {
    setStep(n);
    try {
      window.scrollTo({ top: 0 });
    } catch (e) {
    }
  };
  const goToErr = (key, target) => {
    if (key === "intro") {
      goStep(0);
      return;
    }
    const t = errTarget(key, target);
    if (t) {
      t.style.scrollMarginTop = "90px";
      t.scrollIntoView({ behavior: "smooth", block: target ? "center" : "start" });
      if (target) {
        try {
          t.focus({ preventScroll: true });
        } catch (e) {
        }
      }
    }
  };
  function introNext() {
    const multi = info.release_type === "EP" || info.release_type === "Album";
    if (!String(info.label || "").trim()) {
      setIntroErr(LE("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
      return;
    }
    if (!info.release_type) {
      setIntroErr(LE("Vui l\xF2ng ch\u1ECDn lo\u1EA1i h\xECnh: Single / EP / Album."));
      return;
    }
    if (multi && (info.tracks || []).filter((t) => String((typeof t === "string" ? t : t?.title) || "").trim()).length < (info.release_type === "Album" ? 6 : 4)) {
      setIntroErr(LE("Vui l\xF2ng nh\u1EADp tracklist c\u1EE7a {0} (\xEDt nh\u1EA5t {1} track).", info.release_type, info.release_type === "Album" ? 6 : 4));
      return;
    }
    setIntroErr("");
    goStep(1);
  }
  if (infoOn && step === 0) return /* @__PURE__ */ jsxs8("div", { style: wrap3, className: "rf-shell", children: [
    /* @__PURE__ */ jsx8("style", { children: INFO_MOBILE_CSS }),
    /* @__PURE__ */ jsxs8("div", { style: inner, children: [
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }, children: [
        /* @__PURE__ */ jsx8("b", { style: { letterSpacing: 1 }, children: "VIEENT" }),
        /* @__PURE__ */ jsx8("span", { style: { color: "#666", fontSize: 14 }, children: L("B\u01B0\u1EDBc 1/2") })
      ] }),
      draftBox,
      reopenBox,
      demo && !token && /* @__PURE__ */ jsx8(ForkCards, { value: "new", onPick: (k) => {
        if (k === "phai_sinh") {
          setCarry({ label: info.label, sender_name: info.sender_name, sender_role: info.sender_role, contact_email: info.contact_email });
          window.location.href = "/newphaisinh?fork=phai_sinh";
        }
      } }),
      /* @__PURE__ */ jsx8(ReleaseIntroStep, { f: info, setF: setInfo, onNext: introNext, err: introErr, demo, openAi: aiPolicyOpen })
    ] })
  ] });
  const anyLicensed = RIGHTS.some((r) => f.licensed[r.key]);
  const input = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
  return /* @__PURE__ */ jsx8("form", { onSubmit: submit, style: wrap3, autoComplete: "off", className: `rf-shell${help ? " rf-help" : ""}`, children: /* @__PURE__ */ jsxs8("div", { style: inner, children: [
    /* @__PURE__ */ jsx8("input", { ref: hp, name: "website", tabIndex: -1, autoComplete: "off", "aria-hidden": "true", style: { position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 } }),
    /* @__PURE__ */ jsxs8("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 10 }, children: [
      /* @__PURE__ */ jsx8("b", { style: { letterSpacing: 1 }, children: "VIEENT" }),
      /* @__PURE__ */ jsx8("button", { type: "button", onClick: () => setHelp((h) => !h), "aria-pressed": help, title: L("B\u1EA5m \u0111\u1EC3 xem h\u01B0\u1EDBng d\u1EABn \u0111i\u1EC1n form"), style: { color: help ? OR_DK5 : "#555", fontSize: 13, fontWeight: 700, background: help ? "#fdeadd" : "none", border: `1px dashed ${help ? OR5 : "#bbb"}`, borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }, children: L("\u24D8 H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi") })
    ] }),
    /* @__PURE__ */ jsx8("span", { style: { background: OR5, color: "#fff", fontWeight: 800, padding: "8px 18px", borderRadius: 20, fontSize: 14, display: "inline-block" }, children: L("FORM KHAI B\xC1O") }),
    draftBox,
    reopenBox,
    infoOn && /* @__PURE__ */ jsxs8("button", { type: "button", onClick: () => goStep(0), style: { border: "none", background: "none", color: OR_DK5, fontWeight: 700, cursor: "pointer", padding: "10px 0 0", fontFamily: "inherit" }, children: [
      "\u2190 ",
      info.label || "Label",
      " \xB7 ",
      info.release_type || L("Lo\u1EA1i h\xECnh"),
      " ",
      L("(s\u1EEDa)")
    ] }),
    /* @__PURE__ */ jsx8("h1", { style: { fontSize: 34, margin: "14px 0 4px", lineHeight: 1.15 }, children: infoOn ? L("X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh") : L("Khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc m\u1EDBi") }),
    /* @__PURE__ */ jsx8("style", { children: INFO_MOBILE_CSS }),
    /* @__PURE__ */ jsx8("style", { children: `
        html, body { overflow-x: hidden; }
        .rf-shell, .rf-shell * { box-sizing: border-box; min-width: 0; }
        .rf-shell { overflow-wrap: anywhere; word-break: normal; -webkit-text-size-adjust: 100%; }
        .rf-shell input, .rf-shell textarea, .rf-shell select, .rf-shell button { max-width: 100%; font-size: 16px; }
        .rf-shell h1 { overflow-wrap: break-word; }
        @media (max-width: 560px) {
          .rf-shell { padding: 12px 10px 40px !important; }
          .rf-shell h1 { font-size: 25px !important; line-height: 1.2 !important; }
          .rf-shell h2 { font-size: 18px !important; }
          .rf-shell label { flex: 1 1 100% !important; }
          .rf-shell div[style*="flex: 1 1 200px"] { flex: 1 1 100% !important; }
          .rf-shell input[inputmode="numeric"] { letter-spacing: 6px !important; font-size: 22px !important; }
          .rf-shell input[type="date"] { min-height: 44px; }
          .rf-shell button { min-height: 44px; }
        }
        .rf-help input::placeholder, .rf-help textarea::placeholder { color: #d12a1c; opacity: 0.85; font-weight: 600; }
      ` }),
    /* @__PURE__ */ jsxs8("p", { style: { color: "#555", marginTop: 0 }, children: [
      L("Vui l\xF2ng \u0111i\u1EC1n v\xE0 t\xEDch \u0111\u1EE7 c\xE1c m\u1EE5c."),
      help && /* @__PURE__ */ jsxs8("b", { style: { color: "#d12a1c" }, children: [
        " ",
        L("\u0110ang b\u1EADt h\u01B0\u1EDBng d\u1EABn: ch\u1EEF \u0111\u1ECF trong \xF4 l\xE0 g\u1EE3i \xFD c\u1EA7n \u0111i\u1EC1n.")
      ] })
    ] }),
    /* @__PURE__ */ jsxs8("div", { style: card2, children: [
      /* @__PURE__ */ jsx8(Num2, { id: "sec-meta", n: 1, title: L("Th\xF4ng tin metadata") }),
      infoOn ? /* @__PURE__ */ jsx8(InfoPasteImport, { f: info, setF: setInfo, extraApply: (p) => setF((o) => {
        const n = { ...o };
        META_KEYS.forEach((k) => {
          if (p[k]) n[k] = p[k];
        });
        return n;
      }) }) : /* @__PURE__ */ jsx8(InfoPasteImport, { onlyKeys: META_KEYS, extraApply: (p) => setF((o) => {
        const n = { ...o };
        META_KEYS.forEach((k) => {
          if (p[k]) n[k] = p[k];
        });
        return n;
      }) }),
      META_FIELDS.map((m) => /* @__PURE__ */ jsxs8("div", { style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ jsxs8("label", { style: { fontWeight: 700, fontSize: 14 }, children: [
          m.label,
          ":",
          m.key === "composer" && /* @__PURE__ */ jsx8(InfoTip, { text: composerRule() })
        ] }),
        /* @__PURE__ */ jsx8("div", { style: { position: "relative" }, children: /* @__PURE__ */ jsx8(
          "input",
          {
            style: { ...input, color: OR_DK5, fontWeight: 700 },
            value: f[m.key],
            onChange: (e) => set(m.key, e.target.value),
            maxLength: 200,
            placeholder: help ? HELP[m.key] : "",
            autoComplete: "off"
          }
        ) }),
        infoOn && m.key === "performer" && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 10 }, children: [
          /* @__PURE__ */ jsxs8("label", { style: { fontWeight: 700, fontSize: 14 }, children: [
            L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist"),
            " ",
            /* @__PURE__ */ jsx8("span", { style: { fontWeight: 400, color: "#777", fontSize: 12.5 }, children: L("(n\u1EBFu c\xF3 / if any)") }),
            ":"
          ] }),
          /* @__PURE__ */ jsx8("input", { style: { ...input, color: OR_DK5, fontWeight: 700 }, value: info.featuring || "", onChange: (e) => setInfo((o) => ({ ...o, featuring: e.target.value })), maxLength: 200, autoComplete: "off" })
        ] })
      ] }, m.key)),
      infoOn && /* @__PURE__ */ jsx8(LyricsField, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, value: info.lyrics, onChange: (v) => setInfo((o) => ({ ...o, lyrics: v })) }),
      infoOn && /* @__PURE__ */ jsx8(AiTaggingBlock, { f: info, setF: setInfo, onReenter: () => {
        try {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (e) {
        }
      }, onPolicy: () => {
        setAiPolicyOpen((n) => n + 1);
        goStep(0);
      } })
    ] }),
    dup?.release && !dup.declared && /* @__PURE__ */ jsxs8("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }, children: [
      L("H\u1EC7 th\u1ED1ng nh\u1EADn ra s\u1EA3n ph\u1EA9m"),
      " ",
      /* @__PURE__ */ jsx8("b", { children: dup.release.title }),
      " ",
      L("c\u1EE7a VIEENT \u2014 khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c g\u1EAFn v\xE0o s\u1EA3n ph\u1EA9m n\xE0y.")
    ] }),
    dup?.declared && !unlock && /* @__PURE__ */ jsxs8("div", { style: { ...card2, border: "2px solid #d12a1c", background: "#fff5f4" }, children: [
      /* @__PURE__ */ jsx8("div", { style: { background: "#d12a1c", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 12, padding: "14px 16px", textAlign: "center" }, children: L("B\xE0i h\xE1t \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o, b\u1EA1n c\xF3 ch\u1EAFc mu\u1ED1n xo\xE1 khai b\xE1o c\u0169?") }),
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx8("button", { type: "button", onClick: () => setDupMode("delete"), style: { flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "none", cursor: "pointer", background: dupMode === "delete" ? "#a11" : "#d12a1c", color: "#fff", fontFamily: "inherit" }, children: L("1. \u0110\u1ED3ng \xFD xo\xE1") }),
        /* @__PURE__ */ jsx8("button", { type: "button", onClick: viewOld, style: { flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "2px solid #d12a1c", cursor: "pointer", background: "#fff", color: "#d12a1c", fontFamily: "inherit" }, children: L("2. Xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o") })
      ] }),
      dupMode === "delete" && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 12, fontSize: 14 }, children: [
        /* @__PURE__ */ jsxs8("p", { style: { margin: "0 0 8px" }, children: [
          L("H\xE3y nh\u1EADp email b\u1EA1n \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o \u0111\u1EC3 x\xE1c nh\u1EADn khai b\xE1o tr\u01B0\u1EDBc. Email \u0111\xE3 s\u1EED d\u1EE5ng l\xE0"),
          " ",
          /* @__PURE__ */ jsx8("b", { children: dup.masked || L("(kh\xF4ng c\xF3)") })
        ] }),
        /* @__PURE__ */ jsx8("input", { type: "email", style: input, placeholder: L("Email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o"), value: dd.email, onChange: (e) => setDd((d) => ({ ...d, email: e.target.value })), disabled: !!dd.challenge }),
        /* @__PURE__ */ jsx8("textarea", { style: { ...input, marginTop: 8, minHeight: 70 }, placeholder: L("L\xFD do xo\xE1 khai b\xE1o c\u0169"), value: dd.reason, onChange: (e) => setDd((d) => ({ ...d, reason: e.target.value })), maxLength: 500, disabled: !!dd.challenge }),
        !dd.challenge ? /* @__PURE__ */ jsx8("button", { type: "button", disabled: dd.busy, onClick: sendOldCode, style: { marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" }, children: dd.busy ? L("\u0110ang g\u1EEDi\u2026") : L("G\u1EEDi m\xE3 x\xE1c nh\u1EADn v\u1EC1 email c\u0169") }) : /* @__PURE__ */ jsxs8("div", { style: { marginTop: 8 }, children: [
          /* @__PURE__ */ jsxs8("div", { style: { fontWeight: 700, marginBottom: 4 }, children: [
            L("\u0110\xE3 g\u1EEDi m\xE3 6 s\u1ED1 t\u1EDBi"),
            " ",
            dup.masked,
            L(". Nh\u1EADp m\xE3:")
          ] }),
          /* @__PURE__ */ jsx8("input", { inputMode: "numeric", maxLength: 6, value: dd.code, onChange: (e) => setDd((d) => ({ ...d, code: e.target.value.replace(/\D/g, "").slice(0, 6) })), placeholder: "______", style: { ...input, fontSize: 24, letterSpacing: 8, textAlign: "center", fontWeight: 800 } }),
          /* @__PURE__ */ jsx8("button", { type: "button", disabled: dd.busy || dd.code.length !== 6, onClick: verifyOld, style: { marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" }, children: dd.busy ? L("\u0110ang ki\u1EC3m tra\u2026") : L("X\xE1c nh\u1EADn & xo\xE1 khai b\xE1o c\u0169") })
        ] })
      ] }),
      dupMode === "copy" && dd.copyMsg && /* @__PURE__ */ jsx8("p", { style: { marginTop: 12, fontWeight: 700 }, children: dd.copyMsg }),
      dd.msg && /* @__PURE__ */ jsx8("div", { style: { marginTop: 10, color: "#a11", fontWeight: 700 }, children: dd.msg })
    ] }),
    unlock && /* @__PURE__ */ jsxs8("div", { style: { background: "#fff8e6", border: "1px solid #f0d089", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }, children: [
      L("\u0110\xE3 x\xE1c nh\u1EADn email c\u0169. Khai b\xE1o m\u1EDBi d\u01B0\u1EDBi \u0111\xE2y s\u1EBD"),
      " ",
      /* @__PURE__ */ jsx8("b", { children: L("thay th\u1EBF") }),
      " ",
      L("khai b\xE1o c\u0169 (b\u1EA3n c\u0169 v\u1EABn \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).")
    ] }),
    /* @__PURE__ */ jsxs8("div", { style: locked ? { filter: "blur(3px) grayscale(1)", opacity: 0.45, pointerEvents: "none", userSelect: "none" } : void 0, "aria-hidden": locked, children: [
      multiRel && /* @__PURE__ */ jsx8(TracksDetail, { f: info, setF: setInfo, n: 2 }),
      /* @__PURE__ */ jsxs8("div", { style: card2, children: [
        /* @__PURE__ */ jsx8(Num2, { id: "sec-rights", n: multiRel ? 3 : 2, title: multiRel ? L("X\xE1c nh\u1EADn quy\u1EC1n \u2014 chung cho c\u1EA3 {0}", info.release_type) : L("X\xE1c nh\u1EADn quy\u1EC1n"), sub: multiRel ? L("Ph\u1EA7n n\xE0y \xE1p d\u1EE5ng chung cho t\u1EA5t c\u1EA3 c\xE1c track trong {0}. Track n\xE0o kh\xE1c th\xEC ghi ch\xFA ri\xEAng \u1EDF cu\u1ED1i m\u1EE5c.", info.release_type) : void 0 }),
        /* @__PURE__ */ jsxs8("div", { style: { background: "#fdf1e8", border: `1px solid ${BORDER2}`, borderRadius: 18, padding: 16 }, children: [
          /* @__PURE__ */ jsxs8("p", { style: { marginTop: 0 }, children: [
            L("T\xF4i cam k\u1EBFt c\xF3"),
            " ",
            /* @__PURE__ */ jsx8("b", { children: L("\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n") }),
            " ",
            L("\u0111\u1EC3 ph\xE1t h\xE0nh"),
            " ",
            multiRel ? L("c\xE1c ca kh\xFAc trong {0} n\xE0y", info.release_type) : L("ca kh\xFAc n\xE0y"),
            L(", g\u1ED3m:")
          ] }),
          help && /* @__PURE__ */ jsxs8("div", { style: { background: "#fff", border: "1px solid #f2b58e", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "#d12a1c" }, children: [
            RIGHTS.map((r) => /* @__PURE__ */ jsxs8("div", { style: { marginBottom: 6 }, children: [
              /* @__PURE__ */ jsxs8("b", { children: [
                r.vi,
                rsub(r) ? ` ${rsub(r)}` : "",
                ":"
              ] }),
              " ",
              RIGHT_HELP[r.key]
            ] }, r.key)),
            HOW_HELP().map(([k, v]) => /* @__PURE__ */ jsxs8("div", { children: [
              /* @__PURE__ */ jsxs8("b", { children: [
                k,
                ":"
              ] }),
              " ",
              v
            ] }, k))
          ] }),
          /* @__PURE__ */ jsx8("div", { style: { fontWeight: 700, margin: "10px 0 8px" }, children: L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:") }),
          /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((r) => /* @__PURE__ */ jsx8(Check, { on: !!f.owned[r.key], onChange: (on) => setRight("owned", r.key, on), label: r.vi, sub: rsub(r) }, r.key)) }),
          /* @__PURE__ */ jsx8("div", { style: { fontWeight: 700, margin: "16px 0 8px" }, children: L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:") }),
          /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((r) => /* @__PURE__ */ jsxs8("div", { style: { flex: "1 1 200px", display: "flex", flexDirection: SHOW_RIGHT_EXPIRY ? "column" : "row", gap: 6 }, children: [
            /* @__PURE__ */ jsx8(Check, { on: !!f.licensed[r.key], onChange: (on) => setRight("licensed", r.key, on), label: r.vi, sub: rsub(r) }),
            SHOW_RIGHT_EXPIRY && /* @__PURE__ */ jsxs8("label", { style: { fontSize: 13, fontWeight: 700, opacity: f.licensed[r.key] ? 1 : 0.45 }, children: [
              L("Th\u1EDDi h\u1EA1n (c\xF3 hi\u1EC7u l\u1EF1c \u0111\u1EBFn ng\xE0y):"),
              /* @__PURE__ */ jsx8(
                "input",
                {
                  type: "date",
                  disabled: !f.licensed[r.key],
                  value: f.licensed_until[r.key] || "",
                  onChange: (e) => setF((p) => ({ ...p, licensed_until: { ...p.licensed_until, [r.key]: e.target.value } })),
                  style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: f.licensed[r.key] ? "#fff" : "#f3f3f3" }
                }
              )
            ] })
          ] }, r.key)) }),
          SHOW_RIGHT_EXPIRY && help && /* @__PURE__ */ jsx8("div", { style: { color: "#d12a1c", fontSize: 12, fontWeight: 600, marginTop: 6 }, children: L("Th\u1EDDi h\u1EA1n: ch\u1ECDn ng\xE0y cu\u1ED1i c\xF9ng m\xE0 quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p c\xF2n hi\u1EC7u l\u1EF1c. \u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng gi\u1EDBi h\u1EA1n / ch\u01B0a r\xF5.") }),
          /* @__PURE__ */ jsx8("div", { style: { background: "#fde3d3", border: "1px solid #f2b58e", color: "#b0390b", fontWeight: 700, borderRadius: 12, padding: "12px 14px", margin: "14px 0", fontSize: 14 }, children: L("\u0110\u1ED1i v\u1EDBi c\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, vui l\xF2ng g\u1EEDi k\xE8m x\xE1c nh\u1EADn t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu: \u1EA3nh ch\u1EE5p m\xE0n h\xECnh tin nh\u1EAFn / email ho\u1EB7c h\u1EE3p \u0111\u1ED3ng.") }),
          anyLicensed && /* @__PURE__ */ jsxs8("div", { style: { marginBottom: 14 }, children: [
            /* @__PURE__ */ jsx8("label", { style: { fontWeight: 700, fontSize: 14 }, children: L("Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3 \u2014 Drive, email, h\u1EE3p \u0111\u1ED3ng\u2026):") }),
            /* @__PURE__ */ jsx8("textarea", { style: { ...input, minHeight: 64 }, value: f.proof, onChange: (e) => set("proof", e.target.value), maxLength: 500, placeholder: help ? L("D\xE1n link Drive ch\u1EE9a \u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng, ho\u1EB7c ghi r\xF5 \u0111\xE3 g\u1EEDi cho ai") : "" }),
            /* @__PURE__ */ jsx8(LinkChips, { text: f.proof }),
            (infoToken || infoOn && inboxKey) && /* @__PURE__ */ jsx8("div", { style: { marginTop: 8 }, children: /* @__PURE__ */ jsx8(FileSlot, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, field: "proof.image", label: L("Ho\u1EB7c t\u1EA3i l\xEAn \u1EA3nh ch\u1EE5p minh ch\u1EE9ng (n\u1EBFu c\xF3)"), hint: L("\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng \u2014 \u0111\u01B0\u1EE3c l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m"), value: f.proof_image, onChange: (v) => set("proof_image", v) }) })
          ] }),
          /* @__PURE__ */ jsx8("div", { id: "e-platforms", style: { fontWeight: 700, margin: "10px 0 8px" }, children: L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:") }),
          /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ jsx8(Check, { fit: true, on: f.platforms === "all", onChange: (on) => set("platforms", on ? "all" : ""), label: L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng") }),
            /* @__PURE__ */ jsx8(Check, { fit: true, on: f.platforms === "some", onChange: (on) => set("platforms", on ? "some" : ""), label: L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn") })
          ] }),
          f.platforms === "some" && /* @__PURE__ */ jsx8("input", { style: { ...input, marginTop: 8 }, placeholder: L("N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)"), value: f.platforms_note, onChange: (e) => set("platforms_note", e.target.value), maxLength: 300 }),
          /* @__PURE__ */ jsx8("div", { id: "e-term", style: { fontWeight: 700, margin: "16px 0 8px" }, children: L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:") }),
          /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ jsx8(Check, { fit: true, on: f.term === "perpetual", onChange: (on) => set("term", on ? "perpetual" : ""), label: L("V\u0129nh vi\u1EC5n") }),
            /* @__PURE__ */ jsx8(Check, { fit: true, on: f.term === "limited", onChange: (on) => set("term", on ? "limited" : ""), label: L("C\xF3 th\u1EDDi h\u1EA1n") })
          ] }),
          f.term === "limited" && /* @__PURE__ */ jsx8("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }, children: [["term_from", L("T\u1EEB ng\xE0y")], ["term_to", L("\u0110\u1EBFn ng\xE0y")]].map(([k, lab2]) => /* @__PURE__ */ jsxs8("label", { style: { flex: "1 1 200px", fontSize: 13, fontWeight: 700 }, children: [
            lab2,
            ":",
            /* @__PURE__ */ jsx8(
              "input",
              {
                type: "date",
                value: f[k],
                min: k === "term_to" ? f.term_from || void 0 : void 0,
                onChange: (e) => set(k, e.target.value),
                style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" }
              }
            )
          ] }, k)) })
        ] }),
        multiRel && (info.tracks || []).some((t) => String((typeof t === "string" ? t : t?.title) || "").trim()) && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 16 }, children: [
          /* @__PURE__ */ jsxs8("div", { style: { fontWeight: 800, fontSize: 15 }, children: [
            L("Track n\xE0o kh\xE1c ph\u1EA7n chung?"),
            /* @__PURE__ */ jsx8(InfoTip, { text: L("N\u1EBFu m\u1ED9t track c\xF3 ch\u1EE7 s\u1EDF h\u1EEFu, quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng ho\u1EB7c th\u1EDDi h\u1EA1n kh\xE1c v\u1EDBi ph\u1EA7n x\xE1c nh\u1EADn chung \u1EDF tr\xEAn, h\xE3y ghi r\xF5 \u1EDF \xF4 c\u1EE7a track \u0111\xF3 (v\xED d\u1EE5: track 3 l\xE0 beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC \u0111\u1EC3 tr\u1ED1ng.") })
          ] }),
          /* @__PURE__ */ jsx8("div", { style: { color: "#777", fontSize: 12.5, margin: "4px 0 8px" }, children: L("M\u1ED7i track m\u1EB7c \u0111\u1ECBnh gi\u1ED1ng ph\u1EA7n chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF v\xE0 \u0111i\u1EC1n ri\xEAng n\u1EBFu track \u0111\xF3 kh\xE1c.") }),
          (info.tracks || []).map((t, i) => {
            const tt = typeof t === "string" ? { title: t } : t || {};
            if (!String(tt.title || "").trim()) return null;
            return /* @__PURE__ */ jsx8(TrackRights, { n: i + 1, t: tt, input, help, upd: (patch) => setInfo((o) => ({ ...o, tracks: (o.tracks || []).map((x, xi) => xi === i ? { ...typeof x === "string" ? { title: x } : x, ...patch } : x) })) }, i);
          })
        ] })
      ] }),
      infoOn && /* @__PURE__ */ jsx8(ReleaseInfoSections, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, f: info, setF: setInfo, genreOpts, n0: multiRel ? 4 : 3, core: false }),
      infoOn && /* @__PURE__ */ jsx8(TermsBlock, {}),
      /* @__PURE__ */ jsxs8("div", { style: card2, children: [
        /* @__PURE__ */ jsx8(Num2, { id: "sec-sender", n: infoOn ? (multiRel ? 4 : 3) + infoSectionCount(info) : 3, title: L("Th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi") }),
        /* @__PURE__ */ jsxs8("div", { children: [
          /* @__PURE__ */ jsx8("label", { style: { fontWeight: 700, fontSize: 14 }, children: L("T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin (b\u1EAFt bu\u1ED9c):") }),
          /* @__PURE__ */ jsx8("input", { style: { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" }, value: info.sender_name || "", onChange: (e) => setInfo((o) => ({ ...o, sender_name: e.target.value })), maxLength: 120, placeholder: L("H\u1ECD v\xE0 t\xEAn ng\u01B0\u1EDDi \u0111i\u1EC1n form"), autoComplete: "name" })
        ] }),
        /* @__PURE__ */ jsx8("div", { style: { marginTop: 16 }, children: /* @__PURE__ */ jsx8(RolePicker, { value: info.sender_role || "", onChange: (v) => setInfo((o) => ({ ...o, sender_role: v })) }) }),
        /* @__PURE__ */ jsxs8("div", { style: { marginTop: 16 }, children: [
          /* @__PURE__ */ jsx8("label", { style: { fontWeight: 700, fontSize: 14 }, children: L("Email c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c \u2014 b\u1EA3n ghi nh\u1EADn khai b\xE1o s\u1EBD g\u1EEDi v\u1EC1 \u0111\xE2y):") }),
          /* @__PURE__ */ jsx8(
            "input",
            {
              type: "email",
              inputMode: "email",
              style: { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" },
              value: f.contact_email,
              onChange: (e) => set("contact_email", e.target.value),
              maxLength: 120,
              placeholder: "ten@email.com",
              autoComplete: "email",
              title: L("B\u1EA3n khai b\xE1o (PDF) s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.")
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs8("label", { id: "ck-consent", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }, children: [
        /* @__PURE__ */ jsx8("input", { type: "checkbox", checked: consent, onChange: (e) => setConsent(e.target.checked), style: { width: 20, height: 20, accentColor: OR5, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsx8("span", { children: L("T\xF4i \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn thi\u1EBFt b\u1ECB, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi gian khi t\xF4i g\u1EEDi khai b\xE1o n\xE0y \u2014 ch\u1EC9 nh\u1EB1m m\u1EE5c \u0111\xEDch x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.") })
      ] }),
      /* @__PURE__ */ jsxs8("label", { id: "ck-truth", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }, children: [
        /* @__PURE__ */ jsx8("input", { type: "checkbox", checked: agreeTruth, onChange: (e) => setAgreeTruth(e.target.checked), style: { width: 20, height: 20, accentColor: OR5, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsx8("span", { children: L("T\xF4i cam k\u1EBFt c\xE1c th\xF4ng tin khai b\xE1o l\xE0 ch\xEDnh x\xE1c; t\xF4i l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi to\xE0n b\u1ED9 n\u1ED9i dung \u0111\xE3 g\u1EEDi. T\xF4i ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt \u0111\u1ED1i v\u1EDBi m\u1ECDi khi\u1EBFu n\u1EA1i, tranh ch\u1EA5p ph\xE1t sinh li\xEAn quan \u0111\u1EBFn n\u1ED9i dung \u0111\xE3 khai b\xE1o, v\xE0 hi\u1EC3u r\u1EB1ng VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i, t\u1EA1m ng\u01B0ng ph\xE2n ph\u1ED1i ho\u1EB7c g\u1EE1 b\u1ECF n\u1ED9i dung n\u1EBFu ph\xE1t hi\u1EC7n th\xF4ng tin kh\xF4ng ch\xEDnh x\xE1c ho\u1EB7c c\xF3 tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.") })
      ] }),
      /* @__PURE__ */ jsxs8("label", { id: "ck-terms", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }, children: [
        /* @__PURE__ */ jsx8("input", { type: "checkbox", checked: agreeTerms, onChange: (e) => setAgreeTerms(e.target.checked), style: { width: 20, height: 20, accentColor: OR5, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsxs8("span", { children: [
          L("T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi"),
          " ",
          /* @__PURE__ */ jsx8("a", { href: TERMS_URL || "#terms-block", target: TERMS_URL ? "_blank" : void 0, rel: "noreferrer", onClick: TERMS_URL ? void 0 : openTerms, style: { color: OR_DK5, textDecoration: "underline" }, children: L("\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng") }),
          ", ",
          /* @__PURE__ */ jsx8("a", { href: COPYRIGHT_POLICY_URL || "#terms-block", target: COPYRIGHT_POLICY_URL ? "_blank" : void 0, rel: "noreferrer", onClick: COPYRIGHT_POLICY_URL ? void 0 : openTerms, style: { color: OR_DK5, textDecoration: "underline" }, children: L("Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n") }),
          " ",
          L("v\xE0"),
          " ",
          /* @__PURE__ */ jsx8("a", { href: "#terms-block", onClick: openTerms, style: { color: OR_DK5, textDecoration: "underline" }, children: L("Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI") }),
          " ",
          L("c\u1EE7a VIEENT.")
        ] })
      ] }),
      unlock && /* @__PURE__ */ jsxs8("div", { id: "e-reason", style: { marginBottom: 14 }, children: [
        /* @__PURE__ */ jsx8("label", { style: { fontWeight: 700, fontSize: 14 }, children: L("L\xFD do thay \u0111\u1ED5i khai b\xE1o:") }),
        /* @__PURE__ */ jsx8("textarea", { style: { ...input, minHeight: 70 }, value: changeReason, onChange: (e) => setChangeReason(e.target.value), maxLength: 500, placeholder: L("V\xEC sao b\u1EA1n khai b\xE1o l\u1EA1i?") })
      ] }),
      /* @__PURE__ */ jsx8("div", { style: { background: "#fff7ed", border: "1px solid #f5d9c3", color: "#9a3412", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14, fontWeight: 600 }, children: L("\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha") }),
      errList.length > 0 && /* @__PURE__ */ jsxs8("div", { role: "alert", style: { position: "fixed", left: 12, right: 12, bottom: 12, maxWidth: 680, margin: "0 auto", zIndex: 50, maxHeight: "40vh", overflowY: "auto", background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 14, padding: "12px 38px 12px 14px", fontWeight: 600, fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,.18)" }, children: [
        /* @__PURE__ */ jsx8("button", { type: "button", "aria-label": L("\u0110\xF3ng"), onClick: () => {
          setErrList([]);
          clearErrMarks();
        }, style: { position: "absolute", top: 6, right: 8, border: "none", background: "none", color: "#a11", fontSize: 20, cursor: "pointer", lineHeight: 1 }, children: "\xD7" }),
        errList.length > 1 && /* @__PURE__ */ jsxs8("div", { style: { marginBottom: 6 }, children: [
          L("C\xF2n"),
          " ",
          errList.length,
          " ",
          L("m\u1EE5c c\u1EA7n s\u1EEDa (b\u1EA5m v\xE0o t\u1EEBng m\u1EE5c \u0111\u1EC3 \u0111\u1EBFn ch\u1ED7 c\u1EA7n s\u1EEDa):")
        ] }),
        /* @__PURE__ */ jsx8("ol", { style: { margin: 0, paddingLeft: errList.length > 1 ? 20 : 0, listStyle: errList.length > 1 ? "decimal" : "none" }, children: errList.map((x, i) => /* @__PURE__ */ jsx8("li", { style: { margin: "4px 0" }, children: /* @__PURE__ */ jsx8("a", { href: "#", onClick: (e) => {
          e.preventDefault();
          goToErr(x.key, x.target);
        }, style: { color: "#a11", textDecoration: "underline" }, children: x.msg }) }, i)) })
      ] }),
      err && /* @__PURE__ */ jsxs8("div", { style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 }, children: [
        err,
        result?.failed && /* @__PURE__ */ jsx8("div", { style: { marginTop: 6 }, children: /* @__PURE__ */ jsx8("a", { href: result.pdfBlobUrl, download: "Khai-bao-ban-quyen.pdf", style: { color: OR_DK5 }, children: L("T\u1EA3i file PDF v\u1EEBa t\u1EA1o") }) })
      ] }),
      /* @__PURE__ */ jsx8("button", { type: "submit", disabled: busy, style: { width: "100%", padding: "16px", background: OR5, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }, children: busy ? stage || L("\u0110ang x\u1EED l\xFD\u2026") : L("G\u1EEDi khai b\xE1o") }),
      /* @__PURE__ */ jsxs8("p", { style: { marginTop: 18, borderTop: "2px solid #222", paddingTop: 12, fontWeight: 700 }, children: [
        /* @__PURE__ */ jsx8("span", { style: { color: OR_DK5 }, children: L("L\u01B0u \xFD:") }),
        " ",
        L("Thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.")
      ] })
    ] })
  ] }) });
}
export {
  RightsFormPage as default
};
