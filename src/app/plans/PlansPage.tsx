import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronLeft,
  Layers3,
  Save,
  Scale as Scales,
  Copy,
  Sparkles,
  Star,
  TriangleAlert,
  Wand2,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Card,
  Chip,
  Modal,
  PageHeader,
  SectionCard,
  SegmentedControl,
  SelectField,
  TextField,
} from '@/components/ui';
import { WeeklyGrid } from '@/components/domain/WeeklyGrid';
import { PlanCard, PlanMetricsRow } from '@/components/domain/PlanCard';
import { buildEntries } from '@/lib/entries';
import { generatePlans, type GeneratedPlan } from '@/lib/planner';
import { suggestNextTerm } from '@/lib/prerequisites';
import { DAY_NAMES } from '@/lib/types';
import { durationLabel, minutesToTime, toFa } from '@/lib/toFa';
import { courseUnits } from '@/lib/courses';

const GAP_OPTIONS = [60, 90, 120, 180, 240, 300];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

export function PlansPage() {
  const {
    db,
    user,
    draft,
    settings,
    setDraft,
    updatePlannerSettings,
    createPlan,
    updatePlan,
    duplicatePlan,
    deletePlan,
    notify,
    confirm,
  } = useApp();
  const navigate = useNavigate();

  const [generated, setGenerated] = useState<GeneratedPlan[]>([]);
  const [reason, setReason] = useState('');
  const [usedFallback, setUsedFallback] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [detailPlanId, setDetailPlanId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [renamePlanId, setRenamePlanId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [saveName, setSaveName] = useState('');
  const [saveIndex, setSaveIndex] = useState<number | null>(null);
  const [week, setWeek] = useState<'odd' | 'even'>('odd');

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const myPlans = db.plans.filter((plan) => plan.ownerId === user?.id);
  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const passedIds = chart?.rows.filter((row) => row.status === 'passed').map((row) => row.courseId) ?? [];
  const currentIds = chart?.rows.filter((row) => row.status === 'current').map((row) => row.courseId) ?? [];

  const termOfferings = useMemo(
    () => db.offerings.filter((offering) => offering.termId === term?.id && offering.active),
    [db.offerings, term?.id],
  );

  const candidateCourses = useMemo(() => {
    if (draft.length) {
      return draft
        .map((item) => db.courses.find((course) => course.id === item.courseId))
        .filter((course): course is NonNullable<typeof course> => Boolean(course));
    }
    const scope = db.courses.filter(
      (course) => course.majorId === user?.majorId || course.majorId === '*',
    );
    return suggestNextTerm(scope, passedIds, currentIds, 5);
  }, [draft, db.courses, db.personalCharts, user?.majorId, passedIds, currentIds]);

  const professors = useMemo(
    () => [...new Set(termOfferings.map((offering) => offering.professor))].slice(0, 14),
    [termOfferings],
  );

  const runPlanner = () => {
    const candidates = candidateCourses
      .map((course) => ({
        courseId: course.id,
        offeringIds: termOfferings.filter((offering) => offering.courseId === course.id).map((offering) => offering.id),
      }))
      .filter((candidate) => candidate.offeringIds.length > 0);

    if (!candidates.length) {
      setGenerated([]);
      setReason('درسی برای برنامه‌ریزی پیدا نشد. ابتدا از بخش انتخاب واحد، دروس موردنظر را اضافه کنید.');
      return;
    }

    let result = generatePlans({
      candidates,
      offerings: termOfferings,
      courses: db.courses,
      settings: settings.planner,
      maxResults: 4,
    });
    setUsedFallback(false);

    if (!result.plans.length && !result.rejected.length) {
      // تلاش مجدد با محدودیت‌های بازتر برای نمایش دلیل دقیق‌تر
      const relaxed = generatePlans({
        candidates,
        offerings: termOfferings,
        courses: db.courses,
        settings: { ...settings.planner, maxDaysOnCampus: 6 },
        maxResults: 1,
      });
      if (relaxed.plans.length) {
        setUsedFallback(true);
        result = generatePlans({
          candidates,
          offerings: termOfferings,
          courses: db.courses,
          settings: { ...settings.planner, maxDaysOnCampus: 6 },
          maxResults: 4,
        });
      }
    }

    setGenerated(result.plans);
    setSelectedIndex(0);
    setReason(result.plans.length ? '' : result.reason ?? result.rejected[0]?.reason ?? '');
    if (result.plans.length) {
      notify(`${toFa(result.plans.length)} برنامه پیشنهادی ساخته شد.`, 'success');
    } else {
      notify('برنامه معتبری پیدا نشد؛ محدودیت‌ها را تغییر دهید.', 'warning');
    }
  };

  const detailPlan = myPlans.find((plan) => plan.id === detailPlanId) ?? null;
  const detailItems = detailPlan ? detailPlan.items : generated[selectedIndex]?.items ?? [];
  const detailEntries = useMemo(
    () => buildEntries(detailItems, db.courses, db.offerings),
    [detailItems, db.courses, db.offerings],
  );

  const applyPlan = (items: typeof detailItems) => {
    if (!items.length) {
      notify('برنامه‌ای برای اعمال انتخاب نشده است.', 'warning');
      return;
    }
    setDraft(items);
    notify('برنامه در انتخاب واحد جایگزین شد.', 'success');
    navigate('/courses/select');
  };

  const saveGenerated = () => {
    if (saveIndex === null) return;
    const plan = generated[saveIndex];
    if (!plan) return;
    const name = saveName.trim() || `برنامه هوشمند ${toFa(myPlans.length + 1)}`;
    const created = createPlan(name, plan.items, 'smart', term?.id);
    if (created) {
      updatePlan(created.id, {
        score: plan.score,
        metrics: plan.metrics,
        note: plan.highlights.join(' • '),
      });
      notify(`برنامه «${name}» ذخیره شد.`, 'success');
      setSaveIndex(null);
      setSaveName('');
      setDetailPlanId(created.id);
    }
  };

  const handleDeletePlan = async (planId: string, name: string) => {
    const ok = await confirm({
      title: 'حذف برنامه',
      message: `برنامه «${name}» برای همیشه حذف می‌شود.`,
      confirmLabel: 'حذف',
    });
    if (ok) {
      deletePlan(planId);
      if (detailPlanId === planId) setDetailPlanId(null);
      notify('برنامه حذف شد.', 'info');
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="برنامه‌های جایگزین"
        icon={<ArrowLeftRight size={26} />}
        subtitle="پیشنهاد برنامه‌های بهینه بر اساس دروس انتخابی و ترجیحات شما"
        actions={
          <>
            <Button
              variant="secondary"
              leadingIcon={<Scales size={16} />}
              onClick={() => setCompareOpen(true)}
              disabled={generated.length < 2 && myPlans.length < 2}
            >
              مقایسه برنامه‌ها
            </Button>
            <Button variant="primary" leadingIcon={<Wand2 size={17} />} onClick={runPlanner}>
              تولید برنامه‌های جدید
            </Button>
          </>
        }
      />

      <Card>
        <div className="card__head">
          <div>
            <h2 className="card__title">
              <Sparkles size={18} /> تنظیمات پیشنهاد
            </h2>
            <p className="card__sub">
              موتور برنامه‌ریز بر اساس این محدودیت‌ها ترکیب‌های بدون تداخل را می‌سازد
            </p>
          </div>
          <Badge tone="primary">
            {draft.length
              ? `${toFa(candidateCourses.length)} درس از انتخاب‌های شما`
              : `${toFa(candidateCourses.length)} درس پیشنهادی چارت`}
          </Badge>
        </div>

        <div className="settings-grid">
          <SelectField
            label="حداکثر روز حضور در هفته"
            value={String(settings.planner.maxDaysOnCampus)}
            onChange={(event) => updatePlannerSettings({ maxDaysOnCampus: Number(event.target.value) })}
          >
            {[1, 2, 3, 4, 5, 6].map((value) => (
              <option key={value} value={value}>
                {toFa(value)} روز
              </option>
            ))}
          </SelectField>
          <SelectField
            label="ساعت شروع مجاز"
            value={String(settings.planner.earliestStart / 60)}
            onChange={(event) => updatePlannerSettings({ earliestStart: Number(event.target.value) * 60 })}
          >
            {HOURS.map((hour) => (
              <option key={hour} value={hour}>
                {minutesToTime(hour * 60)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="ساعت پایان مجاز"
            value={String(settings.planner.latestEnd / 60)}
            onChange={(event) => updatePlannerSettings({ latestEnd: Number(event.target.value) * 60 })}
          >
            {HOURS.filter((hour) => hour > settings.planner.earliestStart / 60).map((hour) => (
              <option key={hour} value={hour}>
                {minutesToTime(hour * 60)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="حداکثر فاصله بین کلاس‌ها"
            value={String(settings.planner.maxGapMinutes)}
            onChange={(event) => updatePlannerSettings({ maxGapMinutes: Number(event.target.value) })}
          >
            {GAP_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {durationLabel(value)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="حداقل واحد"
            value={String(settings.planner.minUnits)}
            onChange={(event) => updatePlannerSettings({ minUnits: Number(event.target.value) })}
          >
            {[0, 6, 8, 10, 12, 14, 15, 16, 18].map((value) => (
              <option key={value} value={value}>
                {toFa(value)} واحد
              </option>
            ))}
          </SelectField>
          <SelectField
            label="حداکثر واحد"
            value={String(settings.planner.maxUnits)}
            onChange={(event) => updatePlannerSettings({ maxUnits: Number(event.target.value) })}
          >
            {[12, 15, 16, 18, 20, 21, 24].map((value) => (
              <option key={value} value={value}>
                {toFa(value)} واحد
              </option>
            ))}
          </SelectField>
          <div className="field settings-grid__wide">
            <span className="field__label">ترجیح ساعات کلاس</span>
            <SegmentedControl
              items={[
                { id: 'morning', label: 'صبح‌ها' },
                { id: 'evening', label: 'بعدازظهرها' },
                { id: 'any', label: 'بدون ترجیح' },
              ]}
              value={settings.planner.morningPreference}
              onChange={(value) =>
                updatePlannerSettings({ morningPreference: value as 'morning' | 'evening' | 'any' })
              }
              ariaLabel="ترجیح ساعات کلاس"
            />
          </div>
          <div className="field settings-grid__wide">
            <span className="field__label">روزهای ترجیحی</span>
            <div className="row-wrap gap-1">
              {DAY_NAMES.slice(0, 6).map((day, index) => (
                <Chip
                  key={day}
                  active={settings.planner.favoriteDays.includes(index)}
                  onClick={() =>
                    updatePlannerSettings({
                      favoriteDays: settings.planner.favoriteDays.includes(index)
                        ? settings.planner.favoriteDays.filter((value) => value !== index)
                        : [...settings.planner.favoriteDays, index],
                    })
                  }
                >
                  {day}
                </Chip>
              ))}
            </div>
          </div>
          <div className="field settings-grid__full">
            <span className="field__label">اساتید ترجیحی</span>
            <div className="row-wrap gap-1">
              {professors.slice(0, 10).map((professor) => (
                <Chip
                  key={professor}
                  active={settings.planner.preferredProfessors.includes(professor)}
                  onClick={() =>
                    updatePlannerSettings({
                      preferredProfessors: settings.planner.preferredProfessors.includes(professor)
                        ? settings.planner.preferredProfessors.filter((value) => value !== professor)
                        : [...settings.planner.preferredProfessors, professor],
                    })
                  }
                >
                  {professor}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <div className="row-between mt-4" style={{ flexWrap: 'wrap' }}>
          <p className="t-xs muted">
            معیارها: بدون تداخل، روز آزاد بیشتر، فاصله کمتر، توزیع مناسب و رعایت محدوده واحد
          </p>
          <Button variant="primary" leadingIcon={<Wand2 size={16} />} onClick={runPlanner}>
            تولید برنامه‌های جدید
          </Button>
        </div>
      </Card>

      {reason && (
        <div className="notice notice--warning">
          <TriangleAlert size={18} className="notice__icon" />
          <div className="stack-sm" style={{ gap: 2 }}>
            <strong>برنامه معتبری پیدا نشد</strong>
            <span className="t-xs">{reason}</span>
          </div>
        </div>
      )}

      {usedFallback && generated.length > 0 && (
        <div className="notice notice--info">
          <Sparkles size={16} className="notice__icon" />
          <span>
            با محدودیت روزهای حضور انتخابی برنامه‌ای پیدا نشد؛ نتایج با حداکثر ۶ روز حضور نمایش
            داده می‌شود.
          </span>
        </div>
      )}

      {generated.length > 0 && (
        <SectionCard
          title="پیشنهادهای هوشمند"
          icon={<Star size={18} />}
          subtitle={`${toFa(generated.length)} ترکیب برتر از ${toFa(candidateCourses.length)} درس`}
          action={
            <Button variant="ghost" size="sm" leadingIcon={<Scales size={15} />} onClick={() => setCompareOpen(true)}>
              مقایسه
            </Button>
          }
        >
          <div className="generated-grid">
            {generated.map((plan, index) => {
              const isSelected = detailPlanId === null && selectedIndex === index;
              return (
                <div key={index} className={`generated-card${isSelected ? ' is-active' : ''}`}>
                  <button type="button" className="generated-card__main" onClick={() => { setSelectedIndex(index); setDetailPlanId(null); }}>
                    <div className="row-between">
                      <span className="plan-card__title">
                        {index === 0 && <Star size={15} fill="currentColor" />}
                        برنامه {toFa(index + 1)}
                      </span>
                      <span className="score-pill">{toFa(Math.round(plan.score))} امتیاز</span>
                    </div>
                    <div className="plan-card__metrics">
                      <span>{toFa(plan.metrics.totalUnits)} واحد</span>
                      <span className="plan-card__sep">|</span>
                      <span>{toFa(plan.metrics.daysOnCampus)} روز</span>
                      <span className="plan-card__sep">|</span>
                      <span>{plan.metrics.totalGapMinutes ? durationLabel(plan.metrics.totalGapMinutes) : 'بدون فاصله'}</span>
                    </div>
                    <div className="row-wrap gap-1 mt-2">
                      {plan.highlights.slice(0, 2).map((highlight) => (
                        <Badge key={highlight} tone="success" icon={<Check size={10} />}>
                          {highlight}
                        </Badge>
                      ))}
                      {plan.warnings.slice(0, 1).map((warning) => (
                        <Badge key={warning} tone="warning" icon={<TriangleAlert size={10} />}>
                          {warning}
                        </Badge>
                      ))}
                    </div>
                  </button>
                  <div className="row gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="soft"
                      leadingIcon={<Check size={14} />}
                      onClick={() => {
                        setSelectedIndex(index);
                        setDetailPlanId(null);
                      }}
                    >
                      مشاهده
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      leadingIcon={<Save size={14} />}
                      onClick={() => {
                        setSaveIndex(index);
                        setSaveName(`برنامه هوشمند ${toFa(myPlans.length + 1)}`);
                      }}
                    >
                      ذخیره
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      <Card>
        <div className="card__head">
          <div>
            <h2 className="card__title">
              <CalendarDays size={18} /> جزئیات برنامه
              {detailPlan ? ` — ${detailPlan.name}` : generated.length ? ` — برنامه ${toFa(selectedIndex + 1)}` : ''}
            </h2>
            <p className="card__sub">
              {detailItems.length
                ? `${toFa(detailItems.length)} درس • ${toFa(
                    detailItems.reduce((sum, item) => {
                      const course = db.courses.find((c) => c.id === item.courseId);
                      return sum + (course ? courseUnits(course) : 0);
                    }, 0),
                  )} واحد`
                : 'برنامه‌ای برای نمایش وجود ندارد'}
            </p>
          </div>
          <div className="row gap-2">
            <SegmentedControl
              items={[
                { id: 'odd', label: 'هفته فرد' },
                { id: 'even', label: 'هفته زوج' },
              ]}
              value={week}
              onChange={(value) => setWeek(value as 'odd' | 'even')}
            />
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={<Layers3 size={14} />}
              onClick={() => applyPlan(detailItems)}
              disabled={!detailItems.length}
            >
              اعمال به انتخاب واحد
            </Button>
          </div>
        </div>

        {detailItems.length ? (
          <>
            <WeeklyGrid entries={detailEntries} week={week} />
            {detailPlan && <PlanMetricsRow plan={detailPlan} />}
            {!detailPlan && generated[selectedIndex] && (
              <div className="plan-metrics">
                <span>{toFa(generated[selectedIndex].metrics.totalUnits)} واحد</span>
                <span>{toFa(generated[selectedIndex].metrics.daysOnCampus)} روز حضور</span>
                <span>
                  {generated[selectedIndex].metrics.totalGapMinutes
                    ? `${durationLabel(generated[selectedIndex].metrics.totalGapMinutes)} فاصله`
                    : 'بدون فاصله'}
                </span>
                <span>{toFa(generated[selectedIndex].metrics.freeDays)} روز آزاد</span>
                <span className="score-pill">{toFa(Math.round(generated[selectedIndex].score))} امتیاز</span>
              </div>
            )}
          </>
        ) : (
          <div className="notice notice--info">
            <Sparkles size={16} className="notice__icon" />
            <span>
              برای دیدن برنامه، یا «تولید برنامه‌های جدید» را بزنید یا یکی از برنامه‌های ذخیره‌شده را
              انتخاب کنید.
            </span>
          </div>
        )}
      </Card>

      <SectionCard
        title="برنامه‌های ذخیره‌شده"
        icon={<Save size={18} />}
        subtitle={`${toFa(myPlans.length)} برنامه — قابل کپی، تغییر نام و حذف`}
        action={
          myPlans.length >= 2 ? (
            <Button variant="ghost" size="sm" leadingIcon={<Scales size={15} />} onClick={() => setCompareOpen(true)}>
              مقایسه
            </Button>
          ) : undefined
        }
      >
        {myPlans.length ? (
          <div className="generated-grid">
            {myPlans.map((plan, index) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                index={index}
                best={index === 0}
                active={detailPlanId === plan.id}
                onSelect={() => setDetailPlanId(plan.id)}
                onEdit={() => {
                  setRenamePlanId(plan.id);
                  setRenameValue(plan.name);
                }}
                onDuplicate={() => duplicatePlan(plan.id)}
                onDelete={() => void handleDeletePlan(plan.id, plan.name)}
              />
            ))}
          </div>
        ) : (
          <p className="t-sm muted">
            هنوز برنامه‌ای ذخیره نکرده‌اید. از نتایج پیشنهاد هوشمند یکی را ذخیره کنید یا از بخش
            انتخاب واحد برنامه بسازید.
          </p>
        )}
      </SectionCard>

      <Modal
        open={saveIndex !== null}
        onClose={() => setSaveIndex(null)}
        title="ذخیره برنامه پیشنهادی"
        subtitle="این برنامه به فهرست برنامه‌های ذخیره‌شده اضافه می‌شود"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSaveIndex(null)}>
              انصراف
            </Button>
            <Button variant="primary" onClick={saveGenerated} leadingIcon={<Save size={16} />}>
              ذخیره
            </Button>
          </>
        }
      >
        <div className="stack">
          <TextField
            label="نام برنامه"
            value={saveName}
            onChange={(event) => setSaveName(event.target.value)}
            required
          />
          {saveIndex !== null && generated[saveIndex] && (
            <div className="plan-metrics">
              <span>{toFa(generated[saveIndex].metrics.totalUnits)} واحد</span>
              <span>{toFa(generated[saveIndex].metrics.daysOnCampus)} روز حضور</span>
              <span>{toFa(generated[saveIndex].metrics.freeDays)} روز آزاد</span>
              <span className="score-pill">{toFa(Math.round(generated[saveIndex].score))} امتیاز</span>
            </div>
          )}
          <p className="t-xs muted">
            توجه: گروه‌های دارای ظرفیت تکمیل در پیشنهاد هوشمند کنار گذاشته می‌شوند. می‌توانید بعداً
            به‌صورت دستی از گروه پشتیبان استفاده کنید.
          </p>
        </div>
      </Modal>

      <Modal
        open={renamePlanId !== null}
        onClose={() => setRenamePlanId(null)}
        title="تغییر نام برنامه"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenamePlanId(null)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (renamePlanId && renameValue.trim()) {
                  updatePlan(renamePlanId, { name: renameValue.trim() });
                  notify('نام برنامه تغییر کرد.', 'success');
                  setRenamePlanId(null);
                }
              }}
            >
              ذخیره نام
            </Button>
          </>
        }
      >
        <TextField label="نام برنامه" value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
      </Modal>

      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        size="lg"
        title="مقایسه برنامه‌ها"
        subtitle="مقایسه زمان، تعداد روز و فاصله‌های خالی"
        footer={
          <Button variant="secondary" onClick={() => setCompareOpen(false)}>
            بستن
          </Button>
        }
      >
        <div className="table-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>معیار</th>
                {generated.map((_, index) => (
                  <th key={index}>برنامه {toFa(index + 1)}</th>
                ))}
                {myPlans.map((plan) => (
                  <th key={plan.id}>{plan.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>مجموع واحد</td>
                {generated.map((plan, index) => (
                  <td key={index} className="num">{toFa(plan.metrics.totalUnits)}</td>
                ))}
                {myPlans.map((plan) => (
                  <td key={plan.id} className="num">{toFa(plan.metrics?.totalUnits ?? 0)}</td>
                ))}
              </tr>
              <tr>
                <td>روزهای حضور</td>
                {generated.map((plan, index) => (
                  <td key={index} className="num">{toFa(plan.metrics.daysOnCampus)}</td>
                ))}
                {myPlans.map((plan) => (
                  <td key={plan.id} className="num">{toFa(plan.metrics?.daysOnCampus ?? 0)}</td>
                ))}
              </tr>
              <tr>
                <td>مجموع فاصله خالی</td>
                {generated.map((plan, index) => (
                  <td key={index}>{plan.metrics.totalGapMinutes ? durationLabel(plan.metrics.totalGapMinutes) : 'بدون فاصله'}</td>
                ))}
                {myPlans.map((plan) => (
                  <td key={plan.id}>
                    {plan.metrics?.totalGapMinutes ? durationLabel(plan.metrics.totalGapMinutes) : 'بدون فاصله'}
                  </td>
                ))}
              </tr>
              <tr>
                <td>روزهای آزاد</td>
                {generated.map((plan, index) => (
                  <td key={index} className="num">{toFa(plan.metrics.freeDays)}</td>
                ))}
                {myPlans.map((plan) => (
                  <td key={plan.id} className="num">{toFa(plan.metrics?.freeDays ?? 0)}</td>
                ))}
              </tr>
              <tr>
                <td>امتیاز</td>
                {generated.map((plan, index) => (
                  <td key={index} className="num">{toFa(Math.round(plan.score))}</td>
                ))}
                {myPlans.map((plan) => (
                  <td key={plan.id} className="num">{plan.score ? toFa(Math.round(plan.score)) : '—'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>

      <Card>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div className="row gap-3">
            <span className="icon-tile">
              <Copy size={18} />
            </span>
            <div className="stack-sm" style={{ gap: 0 }}>
              <span className="t-sm fw-bold">برنامه‌ها را با هم مقایسه کن</span>
              <span className="t-xs muted">
                تعداد روز، فاصله‌ها و امتیاز هر برنامه را ببین و بهترین را انتخاب کن.
              </span>
            </div>
          </div>
          <div className="row gap-2">
            <Button variant="secondary" leadingIcon={<Scales size={16} />} onClick={() => setCompareOpen(true)}>
              مقایسه برنامه‌ها
            </Button>
            <Button variant="soft" leadingIcon={<ChevronLeft size={16} />} onClick={() => navigate('/schedule')}>
              برنامه هفتگی
            </Button>
          </div>
        </div>
      </Card>

    </div>
  );
}
