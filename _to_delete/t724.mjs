import { composerError } from "../lib/personName.js";
for (const s of ["Nguyễn Văn A","Nguyễn Văn An, Lê Hoa","Obito","A B","Trần Thành, Ly","", "John Smith & Jo Li"]) console.log(JSON.stringify(s), "=>", composerError(s)||"ok");
