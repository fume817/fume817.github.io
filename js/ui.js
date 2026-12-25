//画面の動き、UI関係のjs
// 自分のPeerIDを表示する
//相手の一覧をサイドバーに並べる
export function renderCompanions(list) {
    const area = document.getElementById("chat-user");
    area.replaceChildren(); //前の表示を空にする

    for (const companion of list) {
        const row = document.createElement("div");
        const icon = document.createElement("span");
        const name = document.createElement("span");
        const time = document.createElement("span");

        icon.textContent = [...companion.name][0]; //名前の頭文字
        name.textContent = companion.name;
        time.textContent = companion.lastChatAT
            ? new Date(companion.lastChatAT).toLocaleString("ja-JP")
            : "会話なし";

        row.className = "companion";
        icon.className = "companion-icon";
        name.className = "companion-name";
        time.className = "companion-time";
        row.append(icon, name, time);
        area.append(row);
    }
}

//右の3画面のうち、指定したidの1つだけを表示する
export function showState(id) {
  document.querySelectorAll(".state").forEach((el) => {
    el.classList.toggle("active", el.id === id);
  });
}

//メッセージを1件表示する
export function renderMessage(text, isMe) {
  const area = document.getElementById("chat-messages");
  const row = document.createElement("div");
  row.textContent = (isMe ? "自分：" : "相手：") + text;
  area.append(row);
}