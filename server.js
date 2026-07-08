const socket = io();
let ringInterval = null;
let audioCtx = null;

// الانضمام للموقع باسم عام للمنصة
socket.emit('join_bobo', "مستخدم bobo");

const callPopup = document.getElementById('call-popup');
const chatBox = document.getElementById('chat-box');
const messageInput = document.getElementById('message-input');

function playMessengerTone() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    let osc1 = audioCtx.createOscillator();
    let gain1 = audioCtx.createGain();
    osc1.type = 'sine'; osc1.frequency.setValueAtTime(650, audioCtx.currentTime);
    gain1.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    osc1.connect(gain1); gain1.connect(audioCtx.destination);
    osc1.start(); osc1.stop(audioCtx.currentTime + 0.15);
}

function startRinging() {
    if (ringInterval) return;
    ringInterval = setInterval(() => {
        playMessengerTone();
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }, 1000);
}

function stopRinging() {
    if (ringInterval) { clearInterval(ringInterval); ringInterval = null; }
    if (navigator.vibrate) navigator.vibrate(0);
}

document.getElementById('start-call-btn').addEventListener('click', () => {
    socket.emit('initiate_call');
    alert("جاري الاتصال بصديقك وتفعيل الرنين وهز هاتفه تلقائياً...");
});

socket.on('incoming_call', (data) => {
    callPopup.classList.remove('hidden');
    startRinging();
});

document.getElementById('btn-accept').addEventListener('click', () => {
    stopRinging();
    callPopup.classList.add('hidden');
    socket.emit('accept_call');
    alert("تم فتح مكالمة الكاميرا الحية بنجاح عبر المتصفح!");
});

document.getElementById('btn-decline').addEventListener('click', () => {
    stopRinging();
    callPopup.classList.add('hidden');
    socket.emit('decline_call');
});

document.getElementById('send-btn').addEventListener('click', () => {
    const txt = messageInput.value.trim();
    if(txt) { socket.emit('chat_message', txt); messageInput.value = ''; }
});

socket.on('chat_message_broadcast', (data) => {
    const div = document.createElement('div');
    div.className = "bg-zinc-900 p-3 rounded-2xl max-w-[85%] text-sm text-right";
    div.innerText = `${data.user}: ${data.message}`;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
});