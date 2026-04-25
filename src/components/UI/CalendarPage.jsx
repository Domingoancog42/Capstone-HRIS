import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, RefreshCw, X } from 'lucide-react';

const CALENDAR_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_VISIBLE_DAY_HOLIDAYS = 2;
const MANUAL_HOLIDAY_STORAGE_KEY = 'hris_admin_calendar_holidays';
const PUBLIC_HOLIDAY_API_BASE = 'https://date.nager.at/api/v3/PublicHolidays';
const PUBLIC_HOLIDAY_COUNTRY_CODE = 'PH';
const CUSTOM_HOLIDAY_TYPE_OPTIONS = [
  'Regular Holiday',
  'Special Non-Working Day',
  'Additional Special Non-Working Day',
  'Special Working Day',
  'Observance',
];

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getMonthLabel(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatHolidayListDate(dateKey) {
  const date = new Date(`${dateKey}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getDefaultHolidayDate(viewDate, today) {
  const isCurrentMonth =
    viewDate.getFullYear() === today.getFullYear() &&
    viewDate.getMonth() === today.getMonth();

  return formatDateKey(
    isCurrentMonth ? today : new Date(viewDate.getFullYear(), viewDate.getMonth(), 1),
  );
}

function getStoredManualHolidays() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const savedHolidays = window.localStorage.getItem(MANUAL_HOLIDAY_STORAGE_KEY);
    const parsedHolidays = savedHolidays ? JSON.parse(savedHolidays) : [];

    return Array.isArray(parsedHolidays)
      ? parsedHolidays.map((holiday) => ({
          ...holiday,
          badges: Array.isArray(holiday.badges) ? holiday.badges : [],
          source: 'custom',
        }))
      : [];
  } catch (error) {
    window.localStorage.removeItem(MANUAL_HOLIDAY_STORAGE_KEY);
    return [];
  }
}

function mapCustomHolidayTypeBadge(holidayType) {
  switch (holidayType) {
    case 'Regular Holiday':
      return {
        label: 'Regular Holiday',
        tone: 'primary',
      };
    case 'Special Non-Working Day':
      return {
        label: 'Special Non-Working Day',
        tone: 'warning',
      };
    case 'Additional Special Non-Working Day':
      return {
        label: 'Additional Special Non-Working Day',
        tone: 'warning',
      };
    case 'Special Working Day':
      return {
        label: 'Special Working Day',
        tone: 'success',
      };
    case 'Observance':
      return {
        label: 'Observance',
        tone: 'neutral',
      };
    default:
      return {
        label: 'Regular Holiday',
        tone: 'primary',
      };
  }
}

function buildCalendarCells(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayIndex + daysInMonth) / 7) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - firstDayIndex + 1;

    if (dayNumber < 1 || dayNumber > daysInMonth) {
      return {
        columnIndex: index % 7,
        dateKey: null,
        dayNumber: null,
        key: `empty-${index}`,
      };
    }

    const date = new Date(year, month, dayNumber);

    return {
      columnIndex: index % 7,
      dateKey: formatDateKey(date),
      dayNumber,
      key: formatDateKey(date),
    };
  });
}

function sortHolidays(holidays) {
  return [...holidays].sort((leftHoliday, rightHoliday) => {
    if (leftHoliday.date === rightHoliday.date) {
      return leftHoliday.title.localeCompare(rightHoliday.title);
    }

    return leftHoliday.date.localeCompare(rightHoliday.date);
  });
}

function normalizeBadgeList(badges) {
  const seenBadgeLabels = new Set();

  return badges.filter((badge) => {
    const normalizedLabel = String(badge?.label || '').trim().toLowerCase();

    if (!normalizedLabel || seenBadgeLabels.has(normalizedLabel)) {
      return false;
    }

    seenBadgeLabels.add(normalizedLabel);
    return true;
  });
}

function mapPublicHolidayBadges(apiHoliday) {
  const typeBadges = Array.isArray(apiHoliday.types)
    ? apiHoliday.types.map((type) => {
        const normalizedType = String(type || '').trim().toLowerCase();

        switch (normalizedType) {
          case 'public':
            return {
              label: 'Public Holiday',
              tone: 'primary',
            };
          case 'bank':
            return {
              label: 'Bank Holiday',
              tone: 'warning',
            };
          case 'school':
            return {
              label: 'School Holiday',
              tone: 'success',
            };
          case 'optional':
            return {
              label: 'Optional Holiday',
              tone: 'warning',
            };
          case 'observance':
            return {
              label: 'Observance',
              tone: 'neutral',
            };
          default:
            return {
              label: String(type).trim(),
              tone: 'neutral',
            };
        }
      })
    : [];

  return normalizeBadgeList([
    ...typeBadges,
    {
      label: apiHoliday.global === false ? 'Local' : 'National',
      tone: apiHoliday.global === false ? 'success' : 'neutral',
    },
  ]);
}

function mapPublicHoliday(apiHoliday) {
  const title = String(apiHoliday.localName || apiHoliday.name || 'Public Holiday').trim();

  return {
    badges: mapPublicHolidayBadges(apiHoliday),
    date: String(apiHoliday.date || ''),
    id: `public-${apiHoliday.date}-${title.toLowerCase().replace(/\s+/g, '-')}`,
    title,
    source: 'public',
  };
}

function getHolidayBadges(holiday) {
  if (holiday.source === 'custom') {
    return [
      mapCustomHolidayTypeBadge(holiday.holidayType),
      {
        label: 'Admin Added',
        tone: 'neutral',
      },
    ];
  }

  return normalizeBadgeList(Array.isArray(holiday.badges) ? holiday.badges : []);
}

function isDateInViewMonth(dateKey, viewDate) {
  if (!dateKey) {
    return false;
  }

  const date = new Date(`${dateKey}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return (
    date.getFullYear() === viewDate.getFullYear() &&
    date.getMonth() === viewDate.getMonth()
  );
}

function getDefaultSelectedDateKey(viewDate, today, monthlyHolidays) {
  const todayKey = formatDateKey(today);

  if (isDateInViewMonth(todayKey, viewDate)) {
    return todayKey;
  }

  if (monthlyHolidays[0]?.date) {
    return monthlyHolidays[0].date;
  }

  return formatDateKey(new Date(viewDate.getFullYear(), viewDate.getMonth(), 1));
}

function mergeHolidays(publicHolidays, manualHolidays) {
  const seenHolidayKeys = new Set();

  return sortHolidays(
    [...publicHolidays, ...manualHolidays].filter((holiday) => {
      const holidayKey = `${holiday.date}::${String(holiday.title).trim().toLowerCase()}`;

      if (seenHolidayKeys.has(holidayKey)) {
        return false;
      }

      seenHolidayKeys.add(holidayKey);
      return true;
    }),
  );
}

export default function CalendarPage() {
  const [today, setToday] = useState(() => new Date());
  const [viewDate, setViewDate] = useState(() => {
    const currentDate = new Date();
    return new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  });
  const [manualHolidays, setManualHolidays] = useState(getStoredManualHolidays);
  const [publicHolidaysByYear, setPublicHolidaysByYear] = useState({});
  const [isPublicHolidayLoading, setIsPublicHolidayLoading] = useState(false);
  const [publicHolidayError, setPublicHolidayError] = useState('');
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [holidayForm, setHolidayForm] = useState(() => ({
    date: getDefaultHolidayDate(new Date(), new Date()),
    holidayType: CUSTOM_HOLIDAY_TYPE_OPTIONS[0],
    title: '',
  }));
  const [formError, setFormError] = useState('');
  const [selectedDateKey, setSelectedDateKey] = useState(() => formatDateKey(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(new Date());
    }, 60000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(
      MANUAL_HOLIDAY_STORAGE_KEY,
      JSON.stringify(manualHolidays),
    );
  }, [manualHolidays]);

  useEffect(() => {
    const viewYear = viewDate.getFullYear();

    if (publicHolidaysByYear[viewYear]) {
      setPublicHolidayError('');
      return undefined;
    }

    const abortController = new AbortController();

    const loadPublicHolidays = async () => {
      setIsPublicHolidayLoading(true);
      setPublicHolidayError('');

      try {
        const response = await fetch(
          `${PUBLIC_HOLIDAY_API_BASE}/${viewYear}/${PUBLIC_HOLIDAY_COUNTRY_CODE}`,
          {
            method: 'GET',
            signal: abortController.signal,
          },
        );

        if (!response.ok) {
          throw new Error('Unable to load live public holidays right now.');
        }

        const payload = await response.json();
        const nextPublicHolidays = Array.isArray(payload)
          ? payload
              .map(mapPublicHoliday)
              .filter((holiday) => holiday.date && holiday.title)
          : [];

        setPublicHolidaysByYear((currentHolidaysByYear) => ({
          ...currentHolidaysByYear,
          [viewYear]: nextPublicHolidays,
        }));
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }

        setPublicHolidayError(
          error.message || 'Unable to load live public holidays right now.',
        );
      } finally {
        if (!abortController.signal.aborted) {
          setIsPublicHolidayLoading(false);
        }
      }
    };

    void loadPublicHolidays();

    return () => {
      abortController.abort();
    };
  }, [publicHolidaysByYear, viewDate]);

  const calendarCells = buildCalendarCells(viewDate);
  const todayKey = formatDateKey(today);
  const monthLabel = getMonthLabel(viewDate);
  const viewYear = viewDate.getFullYear();
  const holidays = useMemo(
    () => mergeHolidays(publicHolidaysByYear[viewYear] || [], manualHolidays),
    [manualHolidays, publicHolidaysByYear, viewYear],
  );
  const holidaysByDate = useMemo(
    () =>
      holidays.reduce((holidayMap, holiday) => {
        const currentHolidays = holidayMap[holiday.date] || [];

        return {
          ...holidayMap,
          [holiday.date]: [...currentHolidays, holiday],
        };
      }, {}),
    [holidays],
  );
  const monthlyHolidays = useMemo(
    () => holidays.filter((holiday) => isDateInViewMonth(holiday.date, viewDate)),
    [holidays, viewDate],
  );

  useEffect(() => {
    setSelectedDateKey((currentSelectedDateKey) => {
      if (currentSelectedDateKey && isDateInViewMonth(currentSelectedDateKey, viewDate)) {
        return currentSelectedDateKey;
      }

      return getDefaultSelectedDateKey(viewDate, today, monthlyHolidays);
    });
  }, [monthlyHolidays, today, viewDate]);

  const openHolidayModal = () => {
    setHolidayForm({
      date: getDefaultHolidayDate(viewDate, today),
      holidayType: CUSTOM_HOLIDAY_TYPE_OPTIONS[0],
      title: '',
    });
    setFormError('');
    setIsHolidayModalOpen(true);
  };

  const closeHolidayModal = () => {
    setIsHolidayModalOpen(false);
    setFormError('');
  };

  const handleHolidayFieldChange = (event) => {
    const { name, value } = event.target;

    setHolidayForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setFormError('');
  };

  const handleHolidaySubmit = (event) => {
    event.preventDefault();

    const nextTitle = holidayForm.title.trim();
    const nextDate = holidayForm.date;
    const nextHolidayType = holidayForm.holidayType;

    if (!nextTitle || !nextDate || !nextHolidayType) {
      setFormError('Please provide a holiday name, date, and type.');
      return;
    }

    const holidayAlreadyExists = holidays.some(
      (holiday) =>
        holiday.date === nextDate &&
        holiday.title.toLowerCase() === nextTitle.toLowerCase(),
    );

    if (holidayAlreadyExists) {
      setFormError('That holiday already exists for the selected date.');
      return;
    }

    setManualHolidays((currentHolidays) =>
      sortHolidays([
        ...currentHolidays,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: nextDate,
          holidayType: nextHolidayType,
          source: 'custom',
          title: nextTitle,
        },
      ]),
    );
    setSelectedDateKey(nextDate);

    closeHolidayModal();
  };

  const handleHolidayDelete = (holidayId) => {
    setManualHolidays((currentHolidays) =>
      currentHolidays.filter((holiday) => holiday.id !== holidayId),
    );
  };

  const showPreviousMonth = () => {
    setViewDate(
      (currentViewDate) =>
        new Date(currentViewDate.getFullYear(), currentViewDate.getMonth() - 1, 1),
    );
  };

  const showNextMonth = () => {
    setViewDate(
      (currentViewDate) =>
        new Date(currentViewDate.getFullYear(), currentViewDate.getMonth() + 1, 1),
    );
  };

  const observanceLabel = `${monthlyHolidays.length} observance${
    monthlyHolidays.length === 1 ? '' : 's'
  }`;

  return (
    <section className="calendar-page">
      <div className="calendar-layout">
        <div className="calendar-panel calendar-main-panel">
          <div className="calendar-board-toolbar">
            <div className="calendar-toolbar">
              <button className="calendar-nav-button" onClick={showPreviousMonth} type="button">
                <ChevronLeft size={16} strokeWidth={2.2} />
                <span>Prev</span>
              </button>

              <button className="calendar-nav-button" onClick={showNextMonth} type="button">
                <span>Next</span>
                <ChevronRight size={16} strokeWidth={2.2} />
              </button>
            </div>

            <div className="calendar-heading">
              <p className="calendar-heading-kicker">Holiday Calendar</p>
              <div className="calendar-month-label">{monthLabel}</div>
            </div>
          </div>

          <div className="calendar-grid-scroll">
            <div className="calendar-grid">
              {CALENDAR_DAYS.map((dayLabel) => (
                <div
                  className="calendar-day-header"
                  key={dayLabel}
                >
                  {dayLabel}
                </div>
              ))}

              {calendarCells.map((cell) => {
                const dayHolidays = cell.dateKey ? holidaysByDate[cell.dateKey] || [] : [];
                const visibleDayHolidays = dayHolidays.slice(0, MAX_VISIBLE_DAY_HOLIDAYS);
                const hiddenHolidayCount = Math.max(
                  0,
                  dayHolidays.length - MAX_VISIBLE_DAY_HOLIDAYS,
                );
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === selectedDateKey;

                return (
                  <button
                    aria-label={
                      cell.dateKey
                        ? `${formatHolidayListDate(cell.dateKey)}`
                        : 'Empty calendar cell'
                    }
                    className={`calendar-day-cell${isToday ? ' is-today' : ''}${
                      isSelected ? ' is-selected' : ''
                    }${dayHolidays.length > 0 ? ' has-holiday' : ''}${
                      cell.dayNumber ? '' : ' is-empty'
                    }`}
                    disabled={!cell.dayNumber}
                    key={cell.key}
                    onClick={() => {
                      if (cell.dateKey) {
                        setSelectedDateKey(cell.dateKey);
                      }
                    }}
                    type="button"
                  >
                    {cell.dayNumber ? (
                      <>
                        <div className="calendar-day-top">
                          <span className="calendar-day-number">{cell.dayNumber}</span>
                          {isToday ? <span className="calendar-today-pill">Today</span> : null}
                        </div>

                        <div className="calendar-day-events">
                          {visibleDayHolidays.map((holiday) => (
                            <div
                              className={`calendar-holiday-pill${
                                holiday.source === 'custom' ? ' is-custom' : ''
                              }`}
                              key={holiday.id}
                            >
                              <span>{holiday.title}</span>
                            </div>
                          ))}

                          {hiddenHolidayCount > 0 ? (
                            <span className="calendar-day-more">{`+${hiddenHolidayCount} more`}</span>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="calendar-panel calendar-sidebar-panel">
          <div className="calendar-sidebar-header">
            <div className="calendar-sidebar-heading">
              <h3>{`${monthLabel} holidays`}</h3>
              <p>{observanceLabel}</p>
            </div>

            <button className="calendar-add-button" onClick={openHolidayModal} type="button">
              <Plus size={16} strokeWidth={2.2} />
              <span>Add Holiday</span>
            </button>
          </div>

          {publicHolidayError ? (
            <p className="auth-error user-management-message">{publicHolidayError}</p>
          ) : null}

          {isPublicHolidayLoading ? (
            <p className="calendar-live-status">
              <RefreshCw size={14} strokeWidth={2.2} />
              <span>Loading live public holidays...</span>
            </p>
          ) : null}

          <div className="calendar-sidebar-list">
            {monthlyHolidays.length ? (
              monthlyHolidays.map((holiday) => {
                const holidayBadges = getHolidayBadges(holiday);
                const isActive = holiday.date === selectedDateKey;

                return (
                  <article
                    className={`calendar-sidebar-item${isActive ? ' is-active' : ''}`}
                    key={holiday.id}
                  >
                    <button
                      className="calendar-sidebar-item-select"
                      onClick={() => setSelectedDateKey(holiday.date)}
                      type="button"
                    >
                      <div className="calendar-sidebar-item-head">
                        <div className="calendar-sidebar-item-copy">
                          <h4 className="calendar-sidebar-item-title">{holiday.title}</h4>
                        </div>

                        <span className="calendar-sidebar-date">
                          {formatHolidayListDate(holiday.date)}
                        </span>
                      </div>

                      <div className="calendar-sidebar-badges">
                        {holidayBadges.map((badge) => (
                          <span
                            className={`calendar-badge is-${badge.tone || 'neutral'}`}
                            key={`${holiday.id}-${badge.label}`}
                          >
                            {badge.label}
                          </span>
                        ))}
                      </div>
                    </button>

                    {holiday.source === 'custom' ? (
                      <div className="calendar-sidebar-item-actions">
                        <button
                          aria-label={`Remove ${holiday.title}`}
                          className="calendar-item-remove"
                          onClick={() => handleHolidayDelete(holiday.id)}
                          type="button"
                        >
                          <X size={14} strokeWidth={2.3} />
                          <span>Remove</span>
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })
            ) : (
              <div className="calendar-empty-state">
                <strong>No holidays scheduled</strong>
                <span>There are no public or custom observances for this month yet.</span>
              </div>
            )}
          </div>
        </aside>
      </div>

      {isHolidayModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal calendar-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Holiday</p>
                <h3>Add custom holiday</h3>
              </div>

              <button className="user-modal-close" onClick={closeHolidayModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleHolidaySubmit}>
              <label className="user-modal-field" htmlFor="holidayTitle">
                <span>Custom holiday name</span>
                <input
                  id="holidayTitle"
                  name="title"
                  onChange={handleHolidayFieldChange}
                  placeholder="Enter holiday name"
                  type="text"
                  value={holidayForm.title}
                />
              </label>

              <label className="user-modal-field" htmlFor="holidayDate">
                <span>Date</span>
                <input
                  id="holidayDate"
                  name="date"
                  onChange={handleHolidayFieldChange}
                  type="date"
                  value={holidayForm.date}
                />
              </label>

              <label className="user-modal-field" htmlFor="holidayType">
                <span>Holiday type</span>
                <select
                  id="holidayType"
                  name="holidayType"
                  onChange={handleHolidayFieldChange}
                  value={holidayForm.holidayType}
                >
                  {CUSTOM_HOLIDAY_TYPE_OPTIONS.map((holidayType) => (
                    <option key={holidayType} value={holidayType}>
                      {holidayType}
                    </option>
                  ))}
                </select>
              </label>

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button className="user-modal-secondary" onClick={closeHolidayModal} type="button">
                  Cancel
                </button>
                <button className="calendar-add-button" type="submit">
                  Save Holiday
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
