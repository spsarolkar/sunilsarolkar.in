"use client";

import { useId, useMemo, useState } from 'react';
import datasetSnapshot from '@/public/projects/ISL/sign_language_dataset.json';
import {
  buildExpressionDataset, paginateExpressions, queryExpressions, splitKeys,
  type ExpressionFilter, type ExpressionSort,
} from './expressionData';
import './expression-explorer.css';

const release = datasetSnapshot.datasets[0];
const splitLabels = { training: 'Train', testing: 'Test', validation: 'Validation' };
const releaseSplits = { training: 'train', validation: 'validation', testing: 'test' } as const;
const splitOrder = ['training', 'validation', 'testing'] as const;
const dataset = buildExpressionDataset(release.signs.flatMap(sign => [
  ...splitKeys.map(split => ({ Expression: sign.name, split, count: String(sign[releaseSplits[split]]) })),
  { Expression: sign.name, split: 'total', count: String(sign.total) },
]));
const number = (value: number) => value.toLocaleString('en-IN');
const sortOptions: { value: string; label: string; sort: ExpressionSort; direction: 'asc' | 'desc' }[] = [
  { value: 'name', label: 'Sign A–Z', sort: 'name', direction: 'asc' },
  { value: 'training-desc', label: 'Training: most first', sort: 'training', direction: 'desc' },
  { value: 'training-asc', label: 'Training: fewest first', sort: 'training', direction: 'asc' },
  { value: 'testing-asc', label: 'Test: fewest first', sort: 'testing', direction: 'asc' },
  { value: 'validation-asc', label: 'Validation: fewest first', sort: 'validation', direction: 'asc' },
  { value: 'total-desc', label: 'Total clips: most first', sort: 'splitSum', direction: 'desc' },
];

export default function ExpressionsPlot() {
  const id = useId();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ExpressionFilter>('all');
  const [sortValue, setSortValue] = useState('name');
  const [threshold, setThreshold] = useState('5');
  const [view, setView] = useState<'bars' | 'bubbles'>('bars');
  const [page, setPage] = useState(0);
  const pageSize = 12;

  const sort = sortOptions.find(option => option.value === sortValue) ?? sortOptions[0];
  const results = useMemo(() => queryExpressions(dataset.expressions, {
    search, filter, threshold: threshold === '' ? 5 : Number(threshold), sort: sort.sort, direction: sort.direction,
  }), [search, filter, threshold, sort.sort, sort.direction]);
  const paged = paginateExpressions(results, page, pageSize);

  function reset() {
    setSearch(''); setFilter('all'); setSortValue('name'); setThreshold('5'); setPage(0);
  }

  const maxCount = Math.max(1, ...dataset.expressions.flatMap(row => splitKeys.map(split => row.counts[split] ?? 0)));
  const maxSplit = Math.max(1, ...Object.values(dataset.splitTotals));
  const maxBin = Math.max(1, ...dataset.trainingDistribution.map(bin => bin.count));
  const maxCategory = Math.max(1, ...release.categories.map(category => category.total));
  const releaseUrl = `${release.repository_url}/tree/${release.revision}`;
  const controlsId = `${id}-controls`;

  return <div className="expression-explorer" data-dataset-revision={release.revision}>
    <p className="prose-copy">This view counts the aligned v2 INCLUDE clips. Videos and keypoints share the same clip IDs, corrected sign labels and split assignments. <a href={releaseUrl}>Open the pinned video release ↗</a></p>

    <dl className="dataset-metrics">
      <div><dt>Aligned clips</dt><dd>{number(release.total)}</dd></div>
      <div><dt>Distinct signs</dt><dd>{number(release.unique_labels)}</dd></div>
      <div><dt>Signs with test clips</dt><dd>{release.split_label_coverage.test}<span> / {release.unique_labels}</span></dd></div>
    </dl>

    <div className="data-overview-grid">
      <figure className="data-panel">
        <figcaption><h3>Clips by split</h3><p>Every split includes all {release.unique_labels} signs.</p></figcaption>
        <ul className="overview-bars">
          {splitOrder.map(split => <li key={split}>
            <div className="chart-value-line"><span><i className={`split-key ${split}`} aria-hidden="true" />{splitLabels[split]}</span><strong>{number(dataset.splitTotals[split])}</strong></div>
            <div className="overview-track" aria-hidden="true"><span className={split} style={{ width: `${100 * dataset.splitTotals[split] / maxSplit}%` }} /></div>
            <p>{dataset.splitCoverage[split]} signs represented</p>
          </li>)}
        </ul>
      </figure>
      <figure className="data-panel">
        <figcaption><h3>How many training clips per sign?</h3><p>Distribution across {dataset.splitCoverage.training} signs.</p></figcaption>
        <ul className="distribution-bars">
          {dataset.trainingDistribution.map(bin => <li key={bin.label}>
            <span>{bin.label}<small> clips</small></span>
            <div className="overview-track" aria-hidden="true"><span className="training" style={{ width: `${100 * bin.count / maxBin}%` }} /></div>
            <strong>{bin.count}<span className="sr-only"> signs</span></strong>
          </li>)}
        </ul>
        <p className="chart-caption">Bar length shows how many signs fall in each training-clip range.</p>
      </figure>
    </div>

    <figure id="clips-by-category" className="data-panel category-chart">
      <figcaption><h3>Clips by category</h3><p>Counts use each clip’s original category. All bars use the same clip scale.</p></figcaption>
      <div className="demo-scroll" tabIndex={0} role="region" aria-label="Clips by category table">
        <table className="demo-table">
          <thead><tr><th scope="col">Category</th>{splitOrder.map(split => <th key={split} scope="col"><i className={`split-key ${split}`} aria-hidden="true" />{splitLabels[split]}</th>)}<th scope="col">Total</th><th scope="col">Split distribution</th></tr></thead>
          <tbody>{release.categories.map(category => <tr key={category.name}>
            <th scope="row">{category.name}</th>
            {splitOrder.map(split => <td key={split}>{number(category[releaseSplits[split]])}</td>)}
            <td>{number(category.total)}</td>
            <td><div className="overview-track category-track" aria-hidden="true">{splitOrder.map(split => <span key={split} className={split} style={{ width: `${100 * category[releaseSplits[split]] / maxCategory}%` }} />)}</div></td>
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">All categories</th>{splitOrder.map(split => <td key={split}>{number(release.splits[releaseSplits[split]])}</td>)}<td>{number(release.total)}</td><td /></tr></tfoot>
        </table>
      </div>
    </figure>

    <div id={controlsId} className="explorer-heading">
      <h3>Explore each sign</h3>
      <p>Sign counts combine clips across categories. Clock’s test clip is in Home, and its training and validation clips are in Electronics.</p>
    </div>
    <div className="explorer-controls">
      <div><label htmlFor={`${id}-search`}>Find a sign</label><input id={`${id}-search`} type="search" value={search} placeholder="Search, e.g. Clock" onChange={event => { setSearch(event.target.value); setPage(0); }} /></div>
      <div><label htmlFor={`${id}-filter`}>Show</label><select id={`${id}-filter`} value={filter} onChange={event => { setFilter(event.target.value as ExpressionFilter); setPage(0); }}>
        <option value="all">All signs</option><option value="low-training">Low training counts</option>
      </select></div>
      <div><label htmlFor={`${id}-sort`}>Sort by</label><select id={`${id}-sort`} value={sortValue} onChange={event => { setSortValue(event.target.value); setPage(0); }}>
        {sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></div>
      {filter === 'low-training' && <div><label htmlFor={`${id}-threshold`}>Training count at most</label><input id={`${id}-threshold`} type="number" min="0" step="1" value={threshold} placeholder="5" onChange={event => { setThreshold(event.target.value === '' ? '' : String(Math.max(0, Math.floor(Number(event.target.value))))); setPage(0); }} /></div>}
    </div>
    <div className="explorer-view-line">
      <fieldset className="explorer-view"><legend className="sr-only">Count display</legend><button type="button" aria-pressed={view === 'bars'} onClick={() => setView('bars')}>Bars</button><button type="button" aria-pressed={view === 'bubbles'} onClick={() => setView('bubbles')}>Bubbles</button></fieldset>
      <button type="button" className="lab-link" onClick={reset}>Reset filters</button>
    </div>
    <p className="chart-caption">{view === 'bars' ? 'Bar length' : 'Bubble area'} shows clip counts on a shared scale from 0 to {maxCount}.</p>

    <div className="explorer-result-line">
      <p role="status" aria-live="polite">{results.length ? `${paged.page * pageSize + 1}–${Math.min((paged.page + 1) * pageSize, results.length)} of ${results.length} ${results.length === 1 ? 'sign' : 'signs'}` : 'No matching signs'}</p>
      <div className="explorer-pagination"><button type="button" onClick={() => setPage(paged.page - 1)} disabled={paged.page === 0} aria-label="Previous signs page">← Previous</button><span>{paged.page + 1} / {paged.pageCount}</span><button type="button" onClick={() => setPage(paged.page + 1)} disabled={paged.page + 1 === paged.pageCount} aria-label="Next signs page">Next →</button></div>
    </div>

    {!results.length && <p className="demo-empty">Try another sign or reset the filters.</p>}
    <ol className={`expression-rows view-${view}`}>
      {paged.items.map(row => <li className="expression-row" key={row.expression}>
        <div className="expression-row-heading"><h4>{row.expression}</h4><span className="chart-caption">{row.splitSum} clips</span></div>
        <div className="expression-splits">{splitOrder.map(split => {
          const count = row.counts[split];
          const diameter = count === null ? 0 : 30 * Math.sqrt(count / maxCount);
          return <div className="split-metric" key={split}>
            <div className="chart-value-line"><span><i className={`split-key ${split}`} aria-hidden="true" />{splitLabels[split]}</span>{count !== null && <strong>{count}</strong>}</div>
            {count === null ? <span className="not-recorded">Not recorded</span> : <div className="count-visual" aria-hidden="true"><span className={split} style={view === 'bars' ? { width: `${100 * count / maxCount}%` } : { width: diameter, height: diameter }} /></div>}
          </div>;
        })}</div>
      </li>)}
    </ol>
    {results.length > pageSize && <a className="lab-link" href={`#${controlsId}`}>Back to explorer controls ↑</a>}

    <details className="analysis-next">
      <summary>What else could we learn from the data?</summary>
      <div className="prose-copy"><p>The split counts show class balance. Additional data could help answer these questions.</p><ul>
        <li><strong>Clip duration and usable frames:</strong> distributions by expression and split, from a full per-clip inventory.</li>
        <li><strong>Pose completeness and movement:</strong> body/hand detection coverage and motion ranges across all clips. The bundled pose sample contains only one demonstration clip.</li>
        <li><strong>Signer balance and overlap:</strong> signer IDs to check whether people appear across training and evaluation splits.</li>
        <li><strong>Confusions and errors:</strong> held-out predictions to compare per-expression precision, recall and recurring mistakes.</li>
      </ul></div>
    </details>
  </div>;
}
