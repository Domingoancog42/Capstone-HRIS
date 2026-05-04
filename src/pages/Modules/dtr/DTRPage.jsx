import React, { useEffect, useState } from 'react';
import { api } from '../../../services/api';

async function fetchAttendanceFromApi(options = {}) {
  const response = await api.get('/attendance.php', {
    params: options.selfService
      ? {
          self: true,
        }
      : undefined,
  });
  return Array.isArray(response.data?.attendance) ? response.data.attendance : [];
}

function formatTime(timeStr) {
  if (!timeStr || timeStr === '--') return '--';
  
  const parsedTime = new Date(`1970-01-01T${timeStr}`);
  if (Number.isNaN(parsedTime.getTime())) return '--';
  
  return new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(parsedTime).toLowerCase();
}

function getBiometricFlag(record, field) {
  return record?.[field] === 1 || record?.[field] === '1' || record?.[field] === true;
}

function isBiometricImported(record) {
  return record?.biometric_imported === 1 || record?.biometric_imported === '1' || record?.biometric_imported === true;
}

function formatDtrLogCell(record, flagField, fallbackTimeField, period, actualTimeField) {
  if (!record) {
    return '--';
  }

  if (actualTimeField && record[actualTimeField]) {
    return formatTime(record[actualTimeField]);
  }

  const fallbackTime = record[fallbackTimeField];

  if (fallbackTime) {
    const parsedTime = new Date(`1970-01-01T${fallbackTime}`);

    if (!Number.isNaN(parsedTime.getTime())) {
      const isMorning = parsedTime.getHours() < 12;

      if (
        !isBiometricImported(record) &&
        ((period === 'am' && isMorning) || (period === 'pm' && !isMorning))
      ) {
        return formatTime(fallbackTime);
      }
    }
  }

  return getBiometricFlag(record, flagField) ? 'Logged' : '--';
}

function getDayAbbr(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
}

function calculateTardiness(timeIn) {
  if (!timeIn) return '--';
  const expectedTime = '08:00:00';
  const timeInDate = new Date(`1970-01-01T${timeIn}`);
  const expectedDate = new Date(`1970-01-01T${expectedTime}`);
  
  if (timeInDate > expectedDate) {
    const diffMs = timeInDate - expectedDate;
    return Math.round(diffMs / 60000);
  }
  return 0;
}

function calculateUndertime(timeOut) {
  if (!timeOut) return '--';
  const expectedTime = '17:00:00';
  const timeOutDate = new Date(`1970-01-01T${timeOut}`);
  const expectedDate = new Date(`1970-01-01T${expectedTime}`);
  
  if (timeOutDate < expectedDate) {
    const diffMs = expectedDate - timeOutDate;
    return Math.round(diffMs / 60000);
  }
  return 0;
}

export default function DTRPage({ user }) {
  const [attendance, setAttendance] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [employeeInfo, setEmployeeInfo] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadAttendance = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextAttendance = await fetchAttendanceFromApi({
          selfService: true,
        });

        if (isMounted) {
          setAttendance(nextAttendance);
          
          if (nextAttendance.length > 0) {
            const firstRecord = nextAttendance[0];
            setEmployeeInfo({
              name: firstRecord.full_name,
              division: firstRecord.division,
              designation: firstRecord.designation,
            });
            
            const firstDate = new Date(firstRecord.attendance_date);
            setSelectedMonth(`${firstDate.getFullYear()}-${String(firstDate.getMonth() + 1).padStart(2, '0')}`);
          }
        }
      } catch (error) {
        if (isMounted) {
          setPageError('Unable to load DTR records right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAttendance();

    return () => {
      isMounted = false;
    };
  }, []);

  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

  const generateMonthDays = () => {
    if (!selectedMonth) return [];
    
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = getDaysInMonth(year, month);
    const days = [];
    
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const record = attendance.find(r => r.attendance_date === dateStr);
      
      days.push({
        day: i,
        dayAbbr: getDayAbbr(dateStr),
        record: record || null,
      });
    }
    
    return days;
  };

  const monthDays = generateMonthDays();
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getSelectedMonthLabel = () => {
    if (!selectedMonth) return '';
    const [year, month] = selectedMonth.split('-').map(Number);
    return `${monthNames[month - 1]} ${year}`;
  };

  const generateMonthOptions = () => {
    const options = [];
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;
    
    // Generate options for the past 12 months to future 3 months
    for (let i = -12; i <= 3; i++) {
      let month = currentMonth + i;
      let year = currentYear;
      
      if (month < 1) {
        month = 12 + month;
        year--;
      } else if (month > 12) {
        month = month - 12;
        year++;
      }
      
      const value = `${year}-${String(month).padStart(2, '0')}`;
      const label = `${monthNames[month - 1]} ${year}`;
      options.push({ value, label });
    }
    
    return options;
  };

  const handleMonthSelect = (event) => {
    setSelectedMonth(event.target.value);
  };

  const timestamp = new Date().toLocaleString('en-PH', {
    month: 'numeric',
    day: 'numeric',
    year: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).replace(',', '');

  return (
    <section className="dtr-form-page">
      <style>{`
        .dtr-form-page {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px;
          background-color: #f0f0f0;
          min-height: 100vh;
          gap: 15px;
        }

        .dtr-filter-wrapper {
          width: 450px;
          display: flex;
          justify-content: flex-end;
          align-items: center;
        }

        .dtr-filter-wrapper label {
          font-size: 13px;
          font-weight: bold;
          margin-right: 10px;
          color: #333;
        }

        .dtr-filter-wrapper select {
          padding: 8px 12px;
          border: 2px solid #ddd;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
          background-color: white;
          min-width: 180px;
          font-weight: 500;
        }

        .dtr-filter-wrapper select:focus {
          outline: none;
          border-color: #007bff;
          box-shadow: 0 0 0 3px rgba(0,123,255,0.25);
        }

        .dtr-print-btn {
          padding: 8px 16px;
          border: 2px solid #007bff;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
          background-color: #007bff;
          color: white;
          font-weight: 600;
          margin-left: 10px;
          transition: all 0.2s ease;
        }

        .dtr-print-btn:hover {
          background-color: #0056b3;
          border-color: #0056b3;
        }

        .dtr-print-btn:active {
          transform: scale(0.98);
        }

        @media print {
          body * {
            visibility: hidden;
          }
          .dtr-container, .dtr-container * {
            visibility: visible;
          }
          .dtr-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            box-shadow: none;
          }
          .dtr-filter-wrapper,
          .dtr-controls {
            display: none !important;
          }
        }

        .dtr-container {
          width: 450px;
          background-color: white;
          padding: 30px;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
          position: relative;
        }

        .timestamp { font-size: 10px; margin-bottom: 5px; }
        .form-num { font-size: 10px; font-style: italic; display: flex; justify-content: space-between; margin-bottom: 10px; }
        .header { text-align: center; margin-bottom: 10px; position: relative; }
        
        .header img { 
          width: 50px; 
          height: auto;
          position: absolute; 
          left: 5px; 
          top: 0; 
        }

        .header h1 { font-size: 14px; margin: 0; text-transform: uppercase; }
        .header h2 { font-size: 12px; margin: 0; font-weight: bold; }
        .employee-name { font-size: 14px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid black; display: inline-block; margin-top: 15px; width: 85%; }

        .hours-container { margin-top: 15px; font-size: 11px; }
        .month-line { margin-bottom: 8px; text-align: left; }
        .underline-text { border-bottom: 1px solid black; display: inline-block; width: 220px; text-align: center; font-weight: bold; }
        
        .official-hours-row { display: flex; justify-content: space-between; align-items: flex-end; }
        .label-left { font-size: 11px; }
        .values-right { text-align: right; line-height: 1.3; font-size: 10px; }
        .underline-val { border-bottom: 1px solid black; display: inline-block; width: 35px; text-align: center; }

        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
        th, td { border: 1.5px solid black; text-align: center; padding: 2px; }
        .am-pm-header { height: 20px; font-weight: bold; }
        .sub-header { font-size: 9px; font-weight: bold; }
        .row-data td { height: 18px; }

        .day-cell { text-align: left; padding-left: 5px; font-weight: bold; width: 60px; }

        .footer { margin-top: 25px; text-align: center; }
        .certification { font-size: 11px; font-style: italic; text-align: center; margin-bottom: 30px; line-height: 1.4; }
        .signature-section { display: flex; flex-direction: column; align-items: center; }
        .line { width: 90%; border-bottom: 1px solid black; margin: 0 auto; }
        .caption { font-size: 10px; margin-top: 4px; }
        .dots { letter-spacing: 2px; margin-top: 15px; font-size: 12px; }
        .bold { font-weight: bold; }

        .loading-message, .error-message {
          text-align: center;
          padding: 40px 20px;
          font-size: 14px;
        }

        .error-message {
          color: #dc3545;
        }
      `}</style>

      {isLoading ? (
        <div className="loading-message">Loading DTR records...</div>
      ) : pageError ? (
        <div className="error-message">{pageError}</div>
      ) : (
        <>
          <div className="dtr-filter-wrapper">
            <label htmlFor="month-filter">Filter by Month:</label>
            <select
              id="month-filter"
              value={selectedMonth}
              onChange={handleMonthSelect}
            >
              {generateMonthOptions().map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button 
              type="button"
              className="dtr-print-btn"
              onClick={() => window.print()}
            >
              🖨️ Print
            </button>
          </div>

          <div className="dtr-container">
            <div className="timestamp">{timestamp}</div>
            <div className="form-num">
              <span>Civil Service Form No. 48</span>
              <span>&gt;&gt;&gt; ORIGINAL COPY</span>
            </div>

            <div className="header">
              <img src="/MGB-logo.png" alt="Mines and Geosciences Bureau Logo" />
              <h1>Mines and Geosciences Bureau - 10</h1>
              <h2>DAILY TIME RECORD</h2>
              <div className="employee-name">{employeeInfo?.name || 'EMPLOYEE NAME'}</div>
            </div>

            <div className="hours-container">
              <div className="month-line">
                For the month of <span className="underline-text">{getSelectedMonthLabel()}</span>
              </div>
              <div className="official-hours-row">
                <div className="label-left">Official hours for arrival and departure</div>
                <div className="values-right">
                  Regular days <span className="underline-val">8.00</span><br />
                  Saturdays <span className="underline-val">4.00</span>
                </div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th rowSpan="2" style={{ width: '15%' }}>Day</th>
                  <th colSpan="2" className="am-pm-header">A M</th>
                  <th colSpan="2" className="am-pm-header">P M</th>
                  <th colSpan="2" className="sub-header">REMARKS<br />IN MINUTES</th>
                </tr>
                <tr className="sub-header">
                  <th style={{ width: '15%' }}>Arrival</th>
                  <th style={{ width: '15%' }}>Departure</th>
                  <th style={{ width: '15%' }}>Arrival</th>
                  <th style={{ width: '15%' }}>Departure</th>
                  <th style={{ width: '8%' }}>T</th>
                  <th style={{ width: '8%' }}>U</th>
                </tr>
              </thead>
              <tbody>
                {monthDays.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ padding: '20px', textAlign: 'center' }}>
                      No DTR records available for this month
                    </td>
                  </tr>
                ) : (
                  monthDays.map((day, index) => {
                    const timeInAM = formatDtrLogCell(day.record, 'time_in_1', 'time_in', 'am', 'time_in_1_value');
                    const timeOutAM = formatDtrLogCell(day.record, 'time_out_1', 'time_out', 'am', 'time_out_1_value');
                    const timeInPM = formatDtrLogCell(day.record, 'time_in_2', 'time_in', 'pm', 'time_in_2_value');
                    const timeOutPM = formatDtrLogCell(day.record, 'time_out_2', 'time_out', 'pm', 'time_out_2_value');

                    const arrivalTime = day.record?.time_in_1_value || day.record?.time_in;
                    const departureTime =
                      day.record?.time_out_2_value ||
                      day.record?.time_out_1_value ||
                      day.record?.time_out;
                    const tardiness = arrivalTime ? calculateTardiness(arrivalTime) : '--';
                    const undertime = departureTime ? calculateUndertime(departureTime) : '--';

                    return (
                      <tr className="row-data" key={index}>
                        <td className="day-cell">{`${day.day} ${day.dayAbbr}`}</td>
                        <td>{timeInAM}</td>
                        <td>{timeOutAM}</td>
                        <td>{timeInPM}</td>
                        <td>{timeOutPM}</td>
                        <td>{tardiness}</td>
                        <td>{undertime}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            <div className="footer">
              <div className="certification">
                I certify on my honor that the above is a true and correct report of the<br />
                hours work performed, record of which was daily at the time of arrival<br />
                and departure from office.
              </div>

              <div className="signature-section">
                <div className="line"></div>
                <div className="caption">Signature</div>
                
                <div className="dots">---------------------------------------------------------</div>
                <div className="caption">VERIFIED as to the prescribed office hours</div>

                <div className="line" style={{ marginTop: '35px' }}></div>
                <div className="caption bold">In Charge</div>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
