const GAVO_COUNT_ENDPOINT = "https://ddcivqwcbtvocvscrqyw.supabase.co/functions/v1/database-count";

function animateNumber(el, to, duration = 650){
    const from = Number(String(el.textContent).replace(/\D/g,'')) || 0;
    const start = performance.now();
    const fmt = new Intl.NumberFormat("da-DK");

    function tick(now){
        const t = Math.min(1, (now - start) / duration);
        const val = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        el.textContent = fmt.format(val);
        if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function setRingProgress(percent){
    const circle = document.querySelector(".gavoPulse__progress");
    if (!circle) return;

    const circumference = 289; // matches CSS
    const clamped = Math.max(0, Math.min(100, percent));
    const offset = circumference * (1 - clamped / 100);
    circle.style.strokeDashoffset = String(offset);
}

async function loadPulseCount(){
    const valueEl = document.getElementById("gavoPulseValue");
    const metaEl = document.getElementById("gavoPulseMeta");
    const pulseEl = document.querySelector(".gavoPulse");
    if (!valueEl || !metaEl || !pulseEl) return;

    try{
        metaEl.textContent = "Opdaterer…";
        const res = await fetch(GAVO_COUNT_ENDPOINT, { cache: "no-store" });
        if (!res.ok) throw new Error("Bad response: " + res.status);

        const data = await res.json();
        const count = Number(data.count ?? 0);

        animateNumber(valueEl, count);

        /* Ring: skalerer “følelsen” af fremdrift uden at låse jer til et max.
           Vi bruger en log-skala så ringen stadig ser levende ud ved små tal. */
        const pseudoPercent = Math.min(100, Math.round(25 + Math.log10(Math.max(1, count)) * 35));
        setRingProgress(pseudoPercent);

        pulseEl.classList.add("isLive");

        const dt = data.updatedAt ? new Date(data.updatedAt) : null;
        metaEl.textContent = dt ? `Sidst opdateret: ${dt.toLocaleString("da-DK")}` : "Opdateret";
    } catch (e){
        metaEl.textContent = "Kunne ikke hente data lige nu.";
    }
}

/* Trigger når sektionen kommer i view (mere “wow” end at starte med det samme) */
const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting){
            loadPulseCount();
            setInterval(loadPulseCount, 60000);
            observer.disconnect();
        }
    });
}, { threshold: 0.35 });

observer.observe(document.getElementById("live"));
