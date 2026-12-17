import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, CircleX,
  CodeXml, Lightbulb, MousePointerClick, Play, RotateCcw,
} from 'lucide-react';
import patterns from '../../src/patterns';
import runChecks from '../../tests/cases';
import Dialog from './Dialog';
import { lessons } from './lessons';

const passed = group => group.results.every(result => result.ok);

function Results({ group }) {
  return (
    <div className="results" aria-live="polite">
      {group.results.map(({ name, ok, message }) => (
        <div key={name} className={ok ? 'case ok' : 'case'}>
          {ok ? <CircleCheck /> : <CircleX />}
          <span>{name}{!ok && <small>{message}</small>}</span>
        </div>
      ))}
    </div>
  );
}

function Lesson({ lesson, group, onCheck, onStart }) {
  const [hint, setHint] = useState(false);
  const [showResults, setShowResults] = useState(false);
  return (
    <div className="body">
      <p>{lesson.goal}</p>
      <div className="path"><CodeXml /><code>practice/{lesson.file}.js</code></div>
      <div className="actions">
        <button className="primary" onClick={async () => { await onCheck(); setShowResults(true); }}>
          <Play />验证本关
        </button>
        <button className="practice" title="从初始订单开始跟练" onClick={onStart}>
          <MousePointerClick />开始跟练
        </button>
        <button className="hint" aria-expanded={hint} onClick={() => setHint(!hint)}>
          <Lightbulb />提示
        </button>
      </div>
      {hint && <p className="tip">{lesson.tip}</p>}
      {showResults && <Results group={group} />}
    </div>
  );
}

// Walkthrough 读取共享步骤并显示练习前后的预期。翻页只改变说明和目标控件，购票操作由用户完成。
function Walkthrough({ guide, onGuide, checking }) {
  const { lesson, index } = guide;
  const step = lesson.steps[index];
  const last = index === lesson.steps.length - 1;
  const panel = useRef(null);
  useEffect(() => {
    panel.current.scrollIntoView({ block: 'nearest' });
  }, [index]);
  return (
    <section className="card walkthrough" aria-label="操作跟练" ref={panel}>
      <div className="walk-head">
        <button onClick={() => onGuide(null)}><ArrowLeft />返回任务</button>
        <button onClick={() => onGuide({ lesson, index: 0 }, true)}><RotateCcw />从头开始</button>
      </div>
      <div className="walk-body" aria-live="polite">
        <div className="walk-meta">
          <strong>{lesson.file.slice(0, 2)}　{lesson.name}</strong>
          <span>步骤 {index + 1} / {lesson.steps.length}</span>
        </div>
        <div className="steps" aria-hidden="true">
          {lesson.steps.map((s, i) => <span key={i} className={i <= index ? 'filled' : ''} />)}
        </div>
        <h2>{lesson.title}</h2>
        <div className="instruction"><MousePointerClick />{step.action}</div>
        <div className="comparison">
          <p><strong>起步版</strong>{step.before}</p>
          <p><strong>完成后</strong>{step.after}</p>
        </div>
        <div className="walk-nav">
          <button disabled={checking || index === 0} onClick={() => onGuide({ lesson, index: index - 1 })}>上一步</button>
          <button className="primary" disabled={checking} onClick={() => onGuide(last ? null : { lesson, index: index + 1 })}>
            {last ? '结束跟练' : '下一步'} <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}

export default function Exercises({ guide, onGuide, checking }) {
  // groups 决定通过关数，active 记录展开的任务。跟练步骤由 App 保存，走完步骤也要通过用例才算完成。
  const [groups, setGroups] = useState(null);
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    // runChecks 可能在组件卸载后才完成。清理时标记本轮结果过期，避免旧回调写入新的验收状态。
    let cancelled = false;
    runChecks(patterns).then(results => {
      if (cancelled) return;
      setGroups(results);
      setActive(Math.max(0, results.findIndex(g => !passed(g))));
    });
    return () => { cancelled = true; };
  }, []);

  if (!groups) return <section className="card task-head" role="status">验收中…</section>;
  const progress = `${groups.filter(passed).length} / ${groups.length} 已完成`;

  async function check(index) {
    // runChecks 仍按八关返回结果，未运行的组没有用例。按索引替换本关，保留其余关卡最新的结果。
    const result = (await runChecks(patterns, index + 1))[index];
    setGroups(current => current.map((group, i) => i === index ? result : group));
  }

  if (guide) return <Walkthrough guide={guide} onGuide={onGuide} checking={checking} />;

  return (
    <section className="card tasks" aria-label="练习任务">
      <div className="task-head">
        <h2>练习任务</h2>
        <span id="progress" aria-live="polite">{progress}</span>
        <button id="verify-all" onClick={async () => { setGroups(await runChecks(patterns)); setShowAll(true); }}>
          <Play />运行全部
        </button>
      </div>
      {lessons.map((lesson, i) => {
        const done = passed(groups[i]);
        return (
          <details key={lesson.file} open={active === i}>
            <summary onClick={event => {
              event.preventDefault();
              setActive(active === i ? -1 : i);
            }}>
              <span className={done ? 'num pass' : 'num'}
                aria-label={`第 ${i + 1} 关，${done ? '已通过' : '待完成'}`}>
                {done ? <Check /> : lesson.file.slice(0, 2)}
              </span>
              <strong>{lesson.name}</strong><small>{lesson.en}</small>
              <i><ChevronDown /></i>
            </summary>
            {active === i && (
              <Lesson lesson={lesson} group={groups[i]} onCheck={() => check(i)}
                onStart={() => onGuide({ lesson, index: 0 }, true)} />
            )}
          </details>
        );
      })}
      {showAll && (
        <Dialog title={`全部验收 · ${progress}`} onClose={() => setShowAll(false)}>
          {groups.map(group => (
            <div key={group.name} className="result-group">
              <h3>{group.name}</h3>
              <Results group={group} />
            </div>
          ))}
        </Dialog>
      )}
    </section>
  );
}
