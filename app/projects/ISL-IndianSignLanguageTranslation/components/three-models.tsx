import styles from "./three-models.module.css";

const models = [
  { name: "BiLSTM", correct: 330, top1: "85.27%", top5: "96.64%", f1: "0.840" },
  { name: "Offline Transformer", correct: 356, top1: "91.99%", top5: "98.45%", f1: "0.910" },
  { name: "Streaming Transformer", correct: 346, top1: "89.41%", top5: "98.71%", f1: "0.884" },
];

export default function ThreeModels() {
  return (
    <section id="corrected-models" className={`content-section ${styles.section}`}>
      <h2>Three ways to recognize a sign</h2>
      <p className="prose-copy">
        Choose a saved clip of Pen, School or you. See each model’s prediction beside the
        reference sign, then follow the streaming model’s decisions as the clip plays.
        All three models used Apple Vision keypoints extracted from the same INCLUDE videos.
      </p>
      <a href="/include-three-models/index.html" className={styles.launch}>Try the three-model demo</a>
      <figure>
        <picture>
          <source media="(max-width: 600px)" srcSet="/include-three-models/demo-phone.png" />
          <img className={styles.screenshot} src="/include-three-models/demo-desktop.png"
               alt="Saved-clip demo with a sign video, three model predictions and a streaming decision timeline" />
        </picture>
        <figcaption>Recorded predictions on INCLUDE footage. <a href="/include-three-models/index.html#credits" className="underline">Video credits and license</a>.</figcaption>
      </figure>

      <h3>Results on 387 held-out clips</h3>
      <p className="prose-copy">
        Each model trained on 3,384 clips and selected its checkpoint using 486 validation clips.
        The corrected test set covers 262 isolated Indian Sign Language signs, with one or two
        clips per sign. The offline Transformer identified 356 of 387 on its first guess.
      </p>
      <div className={styles.tableWrap} role="region" aria-label="Model accuracy comparison" tabIndex={0}>
        <table className="demo-table">
          <caption className="sr-only">Final prediction after observing the complete test clip</caption>
          <thead><tr><th scope="col">Model</th><th scope="col">Correct</th><th scope="col">Top-1</th><th scope="col">Top-5</th><th scope="col">Macro-F1</th></tr></thead>
          <tbody>{models.map(model => (
            <tr key={model.name}><th scope="row">{model.name}</th><td>{model.correct}/387</td>
              <td>{model.top1}</td><td>{model.top5}</td><td>{model.f1}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className="prose-copy">
        The streaming model checked every 250 milliseconds and committed when the same sign led
        three times in a row. Its first commitment was correct on 203 clips and wrong on 179.
        It made no commitment on five. The median first decision came 1.25 seconds into the clip.
        These measurements cover saved videos; performance with new signers and a live iPad camera
        remains unmeasured.
      </p>
      <details className={styles.curves}><summary>Training and validation curves</summary>
        <a href="/include-three-models/learning-curves.png">
          <img src="/include-three-models/learning-curves.png" loading="lazy" alt="Training and validation curves by epoch for the three corrected-split models" />
        </a>
      </details>
    </section>
  );
}
