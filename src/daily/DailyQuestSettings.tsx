import { useEffect, useState } from 'react';
import { Calendar, Check, CheckSquare, ExternalLink, Monitor, PanelRightOpen } from 'lucide-react';
import type { DailyQuestSettings, QuestionEntry } from '../types';
import { chapters } from '../data/chapters';
import { computeMathDailyQuota } from './questEngine';
import { loadQuestions } from '../lib/questionStorage';

interface DailyQuestSettingsProps {
  settings: DailyQuestSettings;
  onChange: (next: DailyQuestSettings) => void;
}

export function DailyQuestSettingsPanel({ settings, onChange }: DailyQuestSettingsProps) {
  const [mathQuestions] = useState<QuestionEntry[]>(() => loadQuestions());
  const [autoStart, setAutoStart] = useState(false);
  const [shortcutMsg, setShortcutMsg] = useState<string | null>(null);
  const isDesktop = Boolean(window.mathDeskDesktop?.isDesktop);
  const quotaInfo = computeMathDailyQuota(settings, mathQuestions);

  useEffect(() => {
    if (!isDesktop || !window.mathDeskDesktop) return;
    void window.mathDeskDesktop.getAutoStart().then(setAutoStart);
  }, [isDesktop]);

  const toggleChapter = (id: string) => {
    const exists = settings.selectedChapterIds.includes(id);
    const next = exists
      ? settings.selectedChapterIds.filter((x) => x !== id)
      : [...settings.selectedChapterIds, id];
    if (next.length === 0) return;
    onChange({ ...settings, selectedChapterIds: next });
  };

  return (
    <div className="dq-settings-panel">
      <section className="dq-settings-card">
        <h3><CheckSquare size={16} /> 每日挑战覆盖的高数章节（已选 {settings.selectedChapterIds.length} / {chapters.length} 章）</h3>
        <div className="dq-chapter-chips">
          {chapters.map((ch) => {
            const active = settings.selectedChapterIds.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                className={`dq-chip${active ? ' is-active' : ''}`}
                onClick={() => toggleChapter(ch.id)}
              >
                {active && <Check size={13} />}
                <span>{String(ch.order).padStart(2, '0')} {ch.shortTitle}</span>
              </button>
            );
          })}
        </div>
        <div className="dq-chip-actions">
          <button
            type="button"
            className="button button-quiet"
            onClick={() => onChange({ ...settings, selectedChapterIds: chapters.map((c) => c.id) })}
          >
            全选 12 章
          </button>
        </div>
      </section>

      <section className="dq-settings-card">
        <h3><Calendar size={16} /> 每日题量配额模式</h3>
        <div className="pill-group" role="group" aria-label="配额模式">
          <button
            type="button"
            className={settings.quotaMode === 'manual' ? 'is-active' : ''}
            onClick={() => onChange({ ...settings, quotaMode: 'manual' })}
          >
            手动固定题量
          </button>
          <button
            type="button"
            className={settings.quotaMode === 'deadline' ? 'is-active' : ''}
            onClick={() => onChange({ ...settings, quotaMode: 'deadline' })}
          >
            按考试日期自动分配
          </button>
        </div>

        {settings.quotaMode === 'manual' ? (
          <label className="dq-quota-row">
            <span>每日题量：<strong>{settings.manualMathQuota} 题/天</strong></span>
            <input
              type="range"
              min={1}
              max={20}
              step={1}
              value={settings.manualMathQuota}
              onChange={(e) => onChange({ ...settings, manualMathQuota: Number(e.target.value) })}
            />
          </label>
        ) : (
          <label className="dq-quota-row">
            <span>目标考试日期：</span>
            <input
              type="date"
              value={settings.targetDate}
              onChange={(e) => onChange({ ...settings, targetDate: e.target.value })}
            />
            <small>
              剩余 {quotaInfo.daysLeft} 天 · 未掌握 {quotaInfo.remainingPool} 题 → 今日自动推荐 {quotaInfo.quota} 题
            </small>
          </label>
        )}
      </section>

      {isDesktop && (
        <section className="dq-settings-card">
          <h3><Monitor size={16} /> Electron 桌面端设置</h3>
          <div className="dq-desktop-actions">
            <label className="dq-toggle-row">
              <input
                type="checkbox"
                checked={autoStart}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setAutoStart(checked);
                  void window.mathDeskDesktop?.setAutoStart(checked);
                }}
              />
              <span>Windows 开机静默自启托盘</span>
            </label>
            <button
              type="button"
              className="button button-outline"
              onClick={() => void window.mathDeskDesktop?.toggleDrawer()}
            >
              <PanelRightOpen size={15} />展开/收起右侧悬浮每日抽屉
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                void window.mathDeskDesktop?.createDesktopShortcut().then((res) => {
                  setShortcutMsg(res.ok ? `桌面快捷方式已创建：${res.path}` : `创建失败：${res.error}`);
                });
              }}
            >
              <ExternalLink size={15} />创建桌面快捷方式
            </button>
          </div>
          {shortcutMsg && <p className="dq-shortcut-msg">{shortcutMsg}</p>}
        </section>
      )}
    </div>
  );
}
