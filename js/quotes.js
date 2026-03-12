/* =============================================
   Motivational Quotes
   ============================================= */

const Quotes = (() => {
    const quotes = [
        { text: "努力は必ず報われる。", author: "王貞治" },
        { text: "千里の道も一歩から。", author: "老子" },
        { text: "継続は力なり。", author: "ことわざ" },
        { text: "学びて時にこれを習ふ、亦た説ばしからずや。", author: "孔子" },
        { text: "今日できることを明日に延ばすな。", author: "ベンジャミン・フランクリン" },
        { text: "失敗は成功のもと。", author: "ことわざ" },
        { text: "天才とは1%のひらめきと99%の努力である。", author: "トーマス・エジソン" },
        { text: "為せば成る、為さねば成らぬ。", author: "上杉鷹山" },
        { text: "小さな一歩が大きな変化を生む。", author: "" },
        { text: "自分を信じろ。君ならできる。", author: "" },
        { text: "学ぶことをやめたら、教えることをやめなければならない。", author: "ロジェ・ルメール" },
        { text: "知識は力なり。", author: "フランシス・ベーコン" },
        { text: "明日はきっと、今日より良い日になる。", author: "" },
        { text: "目標を持つ者だけが、それを達成できる。", author: "" },
        { text: "集中こそが最強の武器だ。", author: "" },
        { text: "人生は勉強だ。一つ一つの出来事が教訓になる。", author: "" },
        { text: "最も難しいのは始めること。あとは続けるだけ。", author: "" },
        { text: "今この瞬間に集中しよう。", author: "" },
        { text: "一歩ずつ前に進めば、必ずゴールにたどり着く。", author: "" },
        { text: "夢を見ることができれば、それは実現できる。", author: "ウォルト・ディズニー" },
    ];

    function getRandom() {
        const q = quotes[Math.floor(Math.random() * quotes.length)];
        return q.author ? `「${q.text}」─ ${q.author}` : `「${q.text}」`;
    }

    return { getRandom };
})();
