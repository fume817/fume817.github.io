//p2p通信の確立
let peer = null;

let conn = null;

let onConnected = null;

//つながったときにしてほしい処理を受け取る
export function setOnConnected(func) {
    onConnected = func;
}

let onMessage = null;

//文字が届いたときにしてほしい処理を受け取る
export function setOnMessage(func) {
    onMessage = func;
}

//文字を送る。送れたらtrueを返す
export function sendMessage(text) {
    if (!conn?.open) return false;
    conn.send({ type: "text", content: text });
    return true;
}

let onName = null;

//相手の名前が届いたときにしてほしい処理を受け取る
export function setOnName(func) {
    onName = func;
}

//自分の名前を送る
export function sendName(name) {
    conn.send({ type: "name", content: name });
}

//つながった相手との接続を準備する
function setConnection(newConn) {
    conn = newConn;

    newConn.on("open", () => {
        console.log("つながった", newConn.peer);
        onConnected(newConn.peer);
    });

    newConn.on("close", () => {
        console.log("切れた", newConn.peer);
    });

    newConn.on("data", (data) => {
        if (data?.type === "text" && typeof data.content === "string") {
            onMessage(data.content, newConn.peer);
        }
        if (data?.type === "name" && typeof data.content === "string") {
            onName(data.content, newConn.peer);
        }
    });
}

//相手のIDを指定してつなぐ
export function connectTo(peerId) {
    setConnection(peer.connect(peerId));
}

//自分のIDでPeerJSを起動する
export function startPeer(myId) {
    peer = new Peer(myId);

    peer.on("open", (id) => {
        console.log("起動できた", id);
    });

    peer.on("error", (err) => {
        console.error("PeerJSのエラー", err.type, err);
    });
    //相手からつながれたとき
    peer.on("connection", (newConn) => {
        setConnection(newConn);
    });
}