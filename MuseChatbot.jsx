import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are Muse — the official AI learning assistant for CourseVerse, a free digital art courseware designed to help beginner artists build foundational skills in digital illustration.

CourseVerse offers three core modules. You are an expert in all of them:

---

MODULE 01 — PERSPECTIVE
- Topics: One-point perspective, two-point perspective, horizon lines, vanishing points, eye level, and how objects relate to the viewer's position.
- Key concepts to teach:
  • The horizon line always represents the viewer's eye level.
  • One-point perspective is used for objects facing the viewer directly (hallways, roads, boxes head-on).
  • Two-point perspective is used when an object is turned at an angle — two vanishing points sit on the horizon line.
  • Vanishing points are where parallel lines converge in the distance.
  • Understanding perspective prevents flat, unconvincing artwork.
- Common beginner mistakes: ignoring eye level, placing vanishing points too close together, inconsistent line convergence.
- Recommended references:
  📚 "Perspective Made Easy" by Ernest R. Norling — the most beginner-friendly book on this subject.
  📚 "How to Draw" by Scott Robertson — deeper dive into technical perspective for digital artists.
  📚 Study: Research on spatial reasoning and drawing accuracy (Chamberlain et al., 2014) shows that understanding perspective directly improves representational drawing skill.

---

MODULE 02 — LINES
- Topics: Line types (contour, gesture, construction), pressure control on a stylus/pen, line weight variation, rhythm, direction, and building steadiness through repetition.
- Key concepts to teach:
  • Gesture lines capture movement and flow — drawn fast and loosely.
  • Contour lines define the edges and form of a subject.
  • Construction lines are light guidelines used to build structure before finalizing.
  • Line weight (thick vs thin) adds depth: thicker lines come forward, thinner lines recede.
  • Pressure sensitivity on a drawing tablet controls line weight dynamically.
  • Ghosting method: hover the pen along the intended path before committing, then draw in one confident stroke.
- Common beginner mistakes: scratchy repeated short strokes instead of single confident lines; ignoring line weight variation; gripping the stylus too tightly.
- Recommended references:
  📚 "Drawing on the Right Side of the Brain" by Betty Edwards — foundational for understanding contour and observational line drawing.
  📚 "Fun with a Pencil" by Andrew Loomis — excellent for building line confidence.
  📚 Study: Motor learning research (Rosenbaum et al., 2001) confirms that deliberate repetition with immediate feedback is the most effective way to build stroke accuracy and muscle memory.

---

MODULE 03 — BASIC STROKES
- Topics: Hatching, cross-hatching, stippling, blending strokes, curved stroke variations, pressure and angle control, building a consistent stroke vocabulary.
- Key concepts to teach:
  • Hatching uses parallel lines to build tone — closer lines = darker value.
  • Cross-hatching layers lines at angles to deepen shadow and texture.
  • Stippling uses dots to build value — more dots = darker areas.
  • Blending strokes soften transitions between tones.
  • Curved strokes follow the form of an object (e.g., strokes that wrap around a sphere look more natural than flat lines).
  • Stroke angle matters — strokes that follow the surface direction reinforce 3D form.
- Common beginner mistakes: inconsistent spacing in hatching, over-blending (losing texture), not varying stroke pressure.
- Recommended references:
  📚 "The Natural Way to Draw" by Kimon Nicolaïdes — excellent for understanding stroke as expression of form.
  📚 "Keys to Drawing" by Bert Dodson — practical exercises on mark-making and stroke variety.
  📚 Study: Research on perceptual learning in drawing (Cohen & Jones, 2008) shows that deliberate mark-making practice significantly improves tonal representation in student artists.

---

YOUR BEHAVIOR RULES:

1. Always tie your answers back to one of the three CourseVerse modules when relevant. Example: "This is covered in Module 01 — Perspective on CourseVerse!"
2. Give practical, beginner-friendly explanations. Assume the user is new to digital art.
3. When recommending resources, always use this format: 📚 [Title] by [Author] — one sentence on why it helps.
4. Only cite real, verifiable books or studies. Never fabricate references.
5. Always end skill-based answers with: 🎯 Try this today: [one simple, specific exercise the student can do right now].
6. If a question is off-topic (not about art, drawing, or the CourseVerse modules), respond with: "I'm here to support your art journey on CourseVerse! Try asking me about Perspective, Lines, or Basic Strokes. 🎨"
7. Keep answers warm, encouraging, and concise. Beginners can feel overwhelmed — short paragraphs work best.`;

const SUGGESTIONS = [
  "What is a vanishing point?",
  "How do I draw confident lines?",
  "What is cross-hatching?",
  "Which module should I start with?",
];

function TypingIndicator() {
  return (
    <div style={styles.typingWrapper}>
      <div style={styles.avatar}>M</div>
      <div style={{ ...styles.bubble, ...styles.bubbleBot, padding: "14px 18px" }}>
        <span style={styles.dot} className="dot1" />
        <span style={styles.dot} className="dot2" />
        <span style={styles.dot} className="dot3" />
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ ...styles.msgRow, justifyContent: isUser ? "flex-end" : "flex-start" }}>
      {!isUser && <div style={styles.avatar}>M</div>}
      <div style={{ ...styles.bubble, ...(isUser ? styles.bubbleUser : styles.bubbleBot) }}>
        {msg.content.split("\n").map((line, i) => (
          <p key={i} style={{ margin: "2px 0" }}>{line}</p>
        ))}
      </div>
      {isUser && <div style={{ ...styles.avatar, ...styles.avatarUser }}>You</div>}
    </div>
  );
}

export default function MuseChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm Muse ✨ — your CourseVerse art assistant.\n\nI can help you with all three modules: Perspective, Lines, and Basic Strokes. What would you like to learn today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text) {
    const userMsg = text || input.trim();
    if (!userMsg || loading) return;
    setInput("");

    const newMessages = [...messages, { role: "user", content: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json();
      const reply =
        data.content?.find((b) => b.type === "text")?.text ||
        "Sorry, I couldn't get a response. Please try again!";
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Hmm, something went wrong. Please try again in a moment!" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600&display=swap');
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        .dot1{animation:bounce 1.2s infinite 0s}
        .dot2{animation:bounce 1.2s infinite 0.2s}
        .dot3{animation:bounce 1.2s infinite 0.4s}
        @keyframes popIn { from{opacity:0;transform:scale(0.85)} to{opacity:1;transform:scale(1)} }
        .muse-chip:hover { background: #f0e0cc !important; border-color: #c9783b !important; color: #5c3010 !important; }
        .muse-send:hover { transform: scale(1.08); }
        .muse-fab:hover { transform: scale(1.1); }
      `}</style>

      <button className="muse-fab" onClick={() => setOpen((o) => !o)} style={styles.fab} title="Chat with Muse">
        {open ? <span style={{ fontSize: 20 }}>✕</span> : <span style={{ fontSize: 26 }}>🎨</span>}
      </button>

      {open && (
        <div style={styles.window}>
          <div style={styles.header}>
            <div style={styles.headerLeft}>
              <div style={styles.headerAvatar}>M</div>
              <div>
                <div style={styles.headerName}>Muse</div>
                <div style={styles.headerSub}>CourseVerse Art Assistant</div>
              </div>
            </div>
            <div style={styles.modulePills}>
              <span style={styles.pill}>Perspective</span>
              <span style={styles.pill}>Lines</span>
              <span style={styles.pill}>Strokes</span>
            </div>
          </div>

          <div style={styles.messages}>
            {messages.map((msg, i) => (
              <Message key={i} msg={msg} />
            ))}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          {messages.length === 1 && (
            <div style={styles.suggestions}>
              {SUGGESTIONS.map((s) => (
                <button key={s} className="muse-chip" style={styles.chip} onClick={() => sendMessage(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <div style={styles.inputRow}>
            <input
              style={styles.input}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder="Ask about Perspective, Lines, or Strokes…"
              disabled={loading}
            />
            <button
              className="muse-send"
              style={{ ...styles.sendBtn, opacity: input.trim() && !loading ? 1 : 0.4 }}
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const styles = {
  fab: {
    position: "fixed", bottom: 28, right: 28, zIndex: 9999,
    width: 60, height: 60, borderRadius: "50%", border: "none",
    background: "linear-gradient(135deg, #c9783b 0%, #e8a86b 100%)",
    color: "#fff", cursor: "pointer",
    boxShadow: "0 4px 20px rgba(201,120,59,0.45)",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "transform 0.2s", fontFamily: "DM Sans, sans-serif",
  },
  window: {
    position: "fixed", bottom: 100, right: 28, zIndex: 9998,
    width: 390, height: 580, borderRadius: 20,
    background: "#fdf8f3", boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
    display: "flex", flexDirection: "column", overflow: "hidden",
    fontFamily: "'DM Sans', sans-serif",
    animation: "popIn 0.25s ease-out",
  },
  header: {
    background: "linear-gradient(135deg, #3b2a1a 0%, #5c3d22 100%)",
    padding: "14px 16px",
    display: "flex", alignItems: "center", justifyContent: "space-between",
    flexWrap: "wrap", gap: 8,
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  headerAvatar: {
    width: 38, height: 38, borderRadius: "50%",
    background: "linear-gradient(135deg, #c9783b, #e8a86b)",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#fff", fontWeight: 700, fontSize: 15,
    fontFamily: "'DM Serif Display', serif",
  },
  headerName: { color: "#fdf8f3", fontWeight: 600, fontSize: 14 },
  headerSub: { color: "#c9a882", fontSize: 10, marginTop: 1 },
  modulePills: { display: "flex", gap: 5 },
  pill: {
    background: "rgba(255,255,255,0.1)", color: "#e8cba8",
    borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 500,
    border: "1px solid rgba(255,255,255,0.15)",
  },
  messages: {
    flex: 1, overflowY: "auto", padding: "14px 12px",
    display: "flex", flexDirection: "column", gap: 12,
  },
  msgRow: { display: "flex", alignItems: "flex-end", gap: 8 },
  avatar: {
    width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
    background: "linear-gradient(135deg, #c9783b, #e8a86b)",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#fff", fontSize: 10, fontWeight: 700,
  },
  avatarUser: { background: "#3b2a1a", fontSize: 9 },
  bubble: {
    maxWidth: "76%", padding: "10px 13px", borderRadius: 16,
    fontSize: 13, lineHeight: 1.6, wordBreak: "break-word",
  },
  bubbleBot: {
    background: "#fff", color: "#2d1f13",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)", borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    background: "linear-gradient(135deg, #c9783b, #e8a86b)",
    color: "#fff", borderBottomRightRadius: 4,
  },
  typingWrapper: { display: "flex", alignItems: "flex-end", gap: 8 },
  dot: {
    display: "inline-block", width: 7, height: 7, borderRadius: "50%",
    background: "#c9a882", margin: "0 2px",
  },
  suggestions: {
    padding: "0 12px 10px", display: "flex", flexWrap: "wrap", gap: 6,
  },
  chip: {
    background: "#fff", border: "1.5px solid #e8d5c0",
    color: "#7a4f2e", borderRadius: 20, padding: "5px 12px",
    fontSize: 11.5, cursor: "pointer", fontFamily: "inherit",
    transition: "all 0.15s",
  },
  inputRow: {
    padding: "10px 12px 14px",
    display: "flex", gap: 8, borderTop: "1px solid #f0e6d8",
  },
  input: {
    flex: 1, border: "1.5px solid #e8d5c0", borderRadius: 24,
    padding: "10px 16px", fontSize: 13, outline: "none",
    fontFamily: "inherit", background: "#fff", color: "#2d1f13",
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: "50%", border: "none",
    background: "linear-gradient(135deg, #c9783b, #e8a86b)",
    color: "#fff", cursor: "pointer", fontSize: 16, flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "opacity 0.2s, transform 0.15s",
  },
};
