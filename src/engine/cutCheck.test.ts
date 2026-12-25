import { spellOutNumbers, wordsUntilCut } from "./cutCheck";

/** Nghe vài giây quanh chỗ cắt phải biết được chỗ cắt đúng hay lệch mấy chữ, dù Whisper nghe sai nhiều chữ. */
let failed = 0;
const check = (name: string, got: unknown, want: unknown) => { const ok = got === want; if (!ok) failed++; console.log(`${ok ? "ĐẠT" : "LỖI"}  ${name}${ok ? "" : `  ${JSON.stringify(got)}`}`); };

const before = "Bê en. Tám. Bốn. Không. Hai.";
const after = "Chiếc bút sắt trên tay Trần Khải Minh khựng lại.";

check("nghe đúng từ câu của cảnh sau thì chỗ cắt nằm ngay đầu đoạn", wordsUntilCut(["Chước", "bút", "sách", "trên", "tay", "chần", "khai", "minh"], before, after), 0);
check("còn nghe thấy đuôi cảnh trước thì chỗ cắt nằm sau đó", wordsUntilCut("Không, hai! Chứ bút sách trên tay".split(" "), before, after), 2);
check("mất chữ đầu của cảnh sau thì chỗ cắt đã qua", wordsUntilCut("bút sắt trên tay trần khải".split(" "), before, after), -1);
check("lời lạ thì không kết luận", wordsUntilCut("hoàn toàn chẳng liên quan gì cả đâu nhé".split(" "), before, after), null);
const read = (text: string) => spellOutNumbers(text).trim().replace(/\s+/g, " ");
check("giờ phút viết bằng chữ số", read("2 giờ 14 phút"), "hai giờ mười bốn phút");
check("số lớn", read("21 105 2024 1.000"), "hai mươi mốt một trăm lẻ năm hai nghìn không trăm hai mươi bốn một nghìn");

if (failed) throw new Error(`${failed} mục lỗi`);
