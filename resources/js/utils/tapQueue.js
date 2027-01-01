/**
 * Antrean tap kartu: input tidak pernah dikunci, request dikirim paralel.
 *
 * Status item:
 *  processing : masih di antrean / menunggu jawaban server
 *  ok         : server menerima (201)
 *  rejected   : server menolak (422)
 *  failed     : tidak ada jawaban yang sah (offline, timeout, sesi habis, error 5xx)
 */
export function createTapQueue({ send, onChange, concurrency = 5, keep = 16, clock = () => Date.now() }) {
    let items = [];
    let active = 0;
    let seq = 0;
    const waiting = [];

    const emit = () => onChange(items);

    const update = (id, patch) => {
        items = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    };

    // Item yang belum selesai tidak pernah dibuang, berapa pun jumlahnya
    const trim = () => {
        let done = 0;
        items = items.filter((item) => item.status === 'processing' || ++done <= keep);
    };

    const pump = () => {
        while (active < concurrency && waiting.length) {
            const job = waiting.shift();
            active += 1;
            Promise.resolve()
                .then(() => send(job))
                .catch(() => ({ status: 'failed', message: 'Tidak ada jawaban dari server. Silakan tap ulang.' }))
                .then((result) => {
                    active -= 1;
                    update(job.id, { ...result, doneAt: clock() });
                    trim();
                    pump();
                    emit();
                });
        }
    };

    return {
        push({ uid, eventType, at }) {
            // Kartu yang sama ditempel lagi saat masih diproses: tidak perlu dikirim dua kali
            const duplicate = items.some((i) => i.status === 'processing' && i.uid === uid && i.eventType === eventType);
            if (duplicate) return false;

            seq += 1;
            const job = { id: `tap-${seq}`, uid, eventType, at, status: 'processing' };
            items = [job, ...items];
            waiting.push(job);
            pump();
            emit();
            return true;
        },
    };
}

export async function sendGateTap({ uid, eventType }, { timeoutMs = 15000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch('/presensi/gate/tap', {
            method: 'POST',
            signal: controller.signal,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
            },
            body: JSON.stringify({ card_uid: uid, event_type: eventType, source: 'RFID' }),
        });

        if (res.status === 419 || res.status === 401) {
            return { status: 'failed', message: 'Sesi habis. Muat ulang halaman lalu tap ulang.' };
        }

        const json = await res.json();
        const answer = {
            message: json.message,
            person: json.person || null,
            eventId: json.event_id || null,
            attendance: json.attendance || null,
        };

        if (res.status === 201) return { ...answer, status: 'ok' };
        if (res.status === 422) return { ...answer, status: 'rejected' };

        return { status: 'failed', message: `Server bermasalah (${res.status}). Silakan tap ulang.` };
    } finally {
        clearTimeout(timer);
    }
}