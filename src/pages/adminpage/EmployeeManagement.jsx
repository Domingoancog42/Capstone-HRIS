import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, ArchiveRestore, Eye, Pencil, Search, UserPlus, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import EmployeeProfilePreviewModal from '../../components/UI/EmployeeProfilePreviewModal';
import useAutoRefresh from '../../hooks/useAutoRefresh';
import { api } from '../../services/api';
import {
  barangays,
  cities,
  getZipCodeForAddressSelection,
  provinces,
  regions,
  resolveAddressSelection,
} from '../../utils/philippineAddressData';

const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say'];
const SALARY_RATE_OPTIONS = ['Monthly', 'Semi-Monthly'];
const EMPLOYMENT_STATUS_OPTIONS = ['Regular', 'JO', 'Contractual'];
const EMPLOYMENT_STATUS_ALIASES = {
  'contract of service': 'JO',
  contractual: 'Contractual',
  jo: 'JO',
  'job order': 'JO',
  permanent: 'Regular',
  regular: 'Regular',
};
const CIVIL_STATUS_OPTIONS = ['Single', 'Married', 'Widowed', 'Separated', 'Divorced'];
const ACCOUNT_ROLE_OPTIONS = [
  { value: 'HR Head', label: 'HR Head' },
  { value: 'HR Staff', label: 'HR Staff' },
  { value: 'Chief', label: 'Chief' },
  { value: 'Regional Director', label: 'Regional Director' },
  { value: 'Employee', label: 'Employee' },
];
const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const HEIGHT_CENTIMETER_OPTIONS = Array.from({ length: 200 }, (_, index) => {
  const centimeters = index + 1;

  return {
    label: `${centimeters} cm`,
    value: String(centimeters),
  };
});
const HEIGHT_FEET_OPTIONS = Array.from({ length: 91 }, (_, index) => {
  const feet = 1 + index / 10;

  return {
    label: `${feet.toFixed(1)} ft`,
    value: (feet * 30.48).toFixed(2),
  };
});
const HEIGHT_OPTION_VALUES = new Set(
  [...HEIGHT_CENTIMETER_OPTIONS, ...HEIGHT_FEET_OPTIONS].map((option) => option.value),
);
const WEIGHT_OPTIONS = Array.from({ length: 1991 }, (_, index) => {
  const weight = 1 + index / 10;

  return {
    label: weight.toFixed(1),
    value: weight.toFixed(1),
  };
});
const WEIGHT_OPTION_VALUES = new Set(WEIGHT_OPTIONS.map((option) => option.value));
const HEIGHT_CENTIMETER_OPTION_ELEMENTS = HEIGHT_CENTIMETER_OPTIONS.map((option) => (
  <option key={`cm-${option.value}`} value={option.value}>
    {option.label}
  </option>
));
const HEIGHT_FEET_OPTION_ELEMENTS = HEIGHT_FEET_OPTIONS.map((option) => (
  <option key={`ft-${option.value}`} value={option.value}>
    {option.label}
  </option>
));
const WEIGHT_OPTION_ELEMENTS = WEIGHT_OPTIONS.map((option) => (
  <option key={option.value} value={option.value}>
    {option.label}
  </option>
));
const DIGIT_ONLY_FIELD_LIMITS = {
  emp_gsis_id_no: 11,
  emp_pagibig_id_no: 11,
  emp_philhealth_id_no: 11,
  phone: 11,
  tin_no: 11,
  zip_code: 4,
};
const REQUIRED_PHONE_LENGTH = 11;
const MIN_EMPLOYEE_AGE = 18;
const MAX_EMPLOYEE_AGE = 100;

const defaultForm = {
  address: '',
  barangay_code: '',
  basic_salary: '',
  blood_type: '',
  city: '',
  city_code: '',
  civil_status: '',
  date_hired: '',
  date_of_birth: '',
  designation_id: '',
  division_id: '',
  e_signature: '',
  email: '',
  emp_gsis_id_no: '',
  emp_pagibig_id_no: '',
  emp_philhealth_id_no: '',
  employee_id: '',
  employment_status: '',
  first_name: '',
  gender: '',
  height: '',
  last_name: '',
  middle_name: '',
  phone: '',
  profile_image: '',
  province: '',
  province_code: '',
  pwd: '0',
  region_code: '',
  salary_rate: '',
  status: 'Active',
  tin_no: '',
  weight: '',
  zip_code: '',
};

function createDefaultForm(employeeId = '') {
  return {
    ...defaultForm,
    employee_id: employeeId,
  };
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchDivisionsFromApi() {
  const response = await api.get('/divisions.php');
  return Array.isArray(response.data?.divisions)
    ? response.data.divisions.map((division) => ({
        ...division,
        is_archived: Number(division.is_archived) === 1,
      }))
    : [];
}

async function fetchDesignationsFromApi() {
  const response = await api.get('/designations.php');
  return Array.isArray(response.data?.designations)
    ? response.data.designations.map((designation) => ({
        ...designation,
        is_archived: Number(designation.is_archived) === 1,
      }))
    : [];
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function normalizeFormValue(value) {
  return value ?? '';
}

function normalizeLookupValue(value) {
  return normalizeFormValue(value).trim().toLowerCase();
}

function matchesEmployeeDivisionFilter(employee, divisionFilterValue, divisionName = '') {
  const normalizedDivisionFilter = normalizeLookupValue(divisionFilterValue);
  const normalizedDivisionName = normalizeLookupValue(divisionName);

  return (
    String(normalizeFormValue(employee?.division_id)) === String(divisionFilterValue) ||
    normalizeLookupValue(employee?.division) === normalizedDivisionFilter ||
    (normalizedDivisionName !== '' &&
      normalizeLookupValue(employee?.division) === normalizedDivisionName)
  );
}

function sanitizeUsernameCandidate(value) {
  return normalizeFormValue(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '')
    .replace(/[._-]{2,}/g, '.');
}

function getSuggestedRoleForEmployee(employee) {
  const designation = normalizeLookupValue(employee?.designation);

  if (designation === 'regional director' || designation === 'oic regional director') {
    return 'Regional Director';
  }

  if (designation === 'hr head') {
    return 'HR Head';
  }

  if (designation === 'hr staff' || designation === 'hr officer') {
    return 'HR Staff';
  }

  if (designation.includes('chief')) {
    return 'Chief';
  }

  return 'Employee';
}

function buildSuggestedUsername(employee, users) {
  const existingUsernames = new Set(
    users.map((user) => normalizeLookupValue(user?.username)).filter(Boolean),
  );
  const emailLocalPart = sanitizeUsernameCandidate(
    normalizeFormValue(employee?.email).split('@')[0],
  );
  const nameBased = sanitizeUsernameCandidate(
    [employee?.first_name, employee?.last_name].filter(Boolean).join('.'),
  );
  const employeeIdBased = sanitizeUsernameCandidate(employee?.employee_id);
  const candidates = [emailLocalPart, nameBased, employeeIdBased].filter(Boolean);

  for (const candidate of candidates) {
    if (!existingUsernames.has(normalizeLookupValue(candidate))) {
      return candidate;
    }
  }

  const fallbackBase = candidates[0] || 'employee';
  let suffix = 2;
  let nextUsername = `${fallbackBase}.${suffix}`;

  while (existingUsernames.has(normalizeLookupValue(nextUsername))) {
    suffix += 1;
    nextUsername = `${fallbackBase}.${suffix}`;
  }

  return nextUsername;
}

function buildTemporaryPassword(employee) {
  const employeeId = normalizeFormValue(employee?.employee_id).trim();

  return `${employeeId || 'employee'}!Aa`;
}

function buildAccountPayload(employee, users, selectedRole) {
  return {
    email: normalizeFormValue(employee.email).trim(),
    password: buildTemporaryPassword(employee),
    role: selectedRole || getSuggestedRoleForEmployee(employee),
    status: 'Active',
    username: buildSuggestedUsername(employee, users),
  };
}

function escapeHtml(value) {
  return normalizeFormValue(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function findMatchingOptionValue(options, value, precision = 0.001) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return null;
  }

  const matchingOption = options.find(
    (option) => Math.abs(Number(option.value) - numericValue) <= precision,
  );

  return matchingOption?.value ?? null;
}

function normalizeHeightSelection(value) {
  const normalizedValue = normalizeFormValue(value);

  if (!normalizedValue) {
    return '';
  }

  return (
    findMatchingOptionValue(
      [...HEIGHT_CENTIMETER_OPTIONS, ...HEIGHT_FEET_OPTIONS],
      normalizedValue,
      0.01,
    ) ?? normalizedValue
  );
}

function normalizeWeightSelection(value) {
  const normalizedValue = normalizeFormValue(value);

  if (!normalizedValue) {
    return '';
  }

  return findMatchingOptionValue(WEIGHT_OPTIONS, normalizedValue, 0.01) ?? normalizedValue;
}

function getCurrentEmployeeIdYear() {
  return new Date().getFullYear();
}

function formatEmployeeId(year, sequence) {
  return `EMP${year}-${String(sequence).padStart(2, '0')}`;
}

function parseEmployeeSequence(employeeId, year) {
  const match = employeeId.trim().match(/^EMP(\d{4})-(\d+)$/i);

  if (!match || Number(match[1]) !== year) {
    return 0;
  }

  return Number(match[2]) || 0;
}

function getNextEmployeeId(employees, year = getCurrentEmployeeIdYear()) {
  const highestSequence = employees.reduce((maxSequence, employee) => {
    const employeeId =
      typeof employee?.employee_id === 'string' ? employee.employee_id : '';
    const employeeSequence = parseEmployeeSequence(employeeId, year);

    return employeeSequence > maxSequence ? employeeSequence : maxSequence;
  }, 0);

  return formatEmployeeId(year, highestSequence + 1);
}

function formatDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDateInputValue(value) {
  const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
  const match = String(value).match(datePattern);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsedDate = new Date(year, month - 1, day);

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null;
  }

  parsedDate.setHours(0, 0, 0, 0);
  return parsedDate;
}

function getAllowedBirthDateRange(referenceDate = new Date()) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const latestAllowedBirthDate = new Date(today);
  latestAllowedBirthDate.setFullYear(today.getFullYear() - MIN_EMPLOYEE_AGE);

  const earliestAllowedBirthDate = new Date(today);
  earliestAllowedBirthDate.setFullYear(today.getFullYear() - MAX_EMPLOYEE_AGE);

  return {
    currentYear: today.getFullYear(),
    maxDate: formatDateInputValue(latestAllowedBirthDate),
    maxDateObject: latestAllowedBirthDate,
    minDate: formatDateInputValue(earliestAllowedBirthDate),
    minDateObject: earliestAllowedBirthDate,
  };
}

function getDateOfBirthValidationMessage(value, referenceDate = new Date()) {
  const normalizedValue = normalizeFormValue(value).trim();

  if (!normalizedValue) {
    return 'Date of birth is required.';
  }

  const parsedDate = parseDateInputValue(normalizedValue);

  if (!parsedDate) {
    return 'Please enter a valid date of birth.';
  }

  const {
    currentYear,
    maxDateObject: latestAllowedBirthDate,
    minDateObject: earliestAllowedBirthDate,
  } = getAllowedBirthDateRange(referenceDate);

  if (parsedDate.getFullYear() === currentYear) {
    return 'Date of birth cannot use the current year.';
  }

  if (parsedDate > latestAllowedBirthDate) {
    return `Employee must be at least ${MIN_EMPLOYEE_AGE} years old.`;
  }

  if (parsedDate < earliestAllowedBirthDate) {
    return `Employee age must be ${MAX_EMPLOYEE_AGE} years old or below.`;
  }

  return '';
}

function getPhoneValidationMessage(value) {
  const normalizedValue = normalizeFormValue(value).trim();

  if (!normalizedValue) {
    return 'Phone number is required.';
  }

  if (normalizedValue.length !== REQUIRED_PHONE_LENGTH) {
    return `Phone number must be exactly ${REQUIRED_PHONE_LENGTH} digits.`;
  }

  return '';
}

function normalizeSelectOptionValue(value, allowedOptions) {
  const normalizedValue = normalizeFormValue(value).trim();

  return allowedOptions.includes(normalizedValue) ? normalizedValue : '';
}

function normalizeEmploymentStatusOptionValue(value) {
  const normalizedValue = normalizeFormValue(value).trim();

  if (!normalizedValue) {
    return '';
  }

  const aliasedValue = EMPLOYMENT_STATUS_ALIASES[normalizedValue.toLowerCase()];
  return EMPLOYMENT_STATUS_OPTIONS.includes(aliasedValue || normalizedValue)
    ? aliasedValue || normalizedValue
    : '';
}

async function showEmployeeFormAlert(message, icon = 'warning') {
  await Swal.fire({
    icon,
    padding: '0.85rem 1rem',
    position: 'top',
    showConfirmButton: false,
    text: message,
    timer: 2600,
    timerProgressBar: true,
    toast: true,
    width: '26rem',
  });
}

function sanitizeFormInput(name, value) {
  const maxLength = DIGIT_ONLY_FIELD_LIMITS[name];

  if (!maxLength) {
    return value;
  }

  return value.replace(/\D/g, '').slice(0, maxLength);
}

function renderFieldLabel(label, isRequired = false) {
  return (
    <span>
      {label}
      {isRequired ? (
        <span aria-hidden="true" className="user-modal-required">
          *
        </span>
      ) : null}
    </span>
  );
}

export default function EmployeeManagement({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState(null);
  const [formData, setFormData] = useState(defaultForm);
  const [formError, setFormError] = useState('');
  const [pageError, setPageError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [previewEmployee, setPreviewEmployee] = useState(null);
  const [processingEmployeeId, setProcessingEmployeeId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [regionOptions, setRegionOptions] = useState([]);
  const [provinceOptions, setProvinceOptions] = useState([]);
  const [cityOptions, setCityOptions] = useState([]);
  const [barangayOptions, setBarangayOptions] = useState([]);
  const [isLoadingRegions, setIsLoadingRegions] = useState(false);
  const [isLoadingProvinces, setIsLoadingProvinces] = useState(false);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [isLoadingBarangays, setIsLoadingBarangays] = useState(false);
  const canCreateAccounts = user?.role === 'Admin';
  const divisionFilterValue = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    return searchParams.get('division')?.trim() || '';
  }, [location.search]);

  useEffect(() => {
    let isMounted = true;

    const loadEmployeeData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [nextEmployees, nextDivisions, nextDesignations, nextUsers] =
          await Promise.all([
            fetchEmployeesFromApi(),
            fetchDivisionsFromApi(),
            fetchDesignationsFromApi(),
            fetchUsersFromApi(),
          ]);

        if (isMounted) {
          setEmployees(nextEmployees);
          setDivisions(nextDivisions);
          setDesignations(nextDesignations);
          setUsers(nextUsers);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load employees right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadEmployeeData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => {
      void (async () => {
        try {
          const [nextEmployees, nextUsers] = await Promise.all([
            fetchEmployeesFromApi(),
            fetchUsersFromApi(),
          ]);
          setEmployees(nextEmployees);
          setUsers(nextUsers);
        } catch {
          // Silent failure keeps last-known-good data visible.
        }
      })();
    },
    { enabled: true },
  );

  useEffect(() => {
    let isMounted = true;

    const loadRegions = async () => {
      setIsLoadingRegions(true);

      try {
        const nextRegions = await regions();

        if (isMounted) {
          setRegionOptions(nextRegions);
        }
      } catch (error) {
        if (isMounted) {
          setPageError((currentError) =>
            currentError || 'Unable to load Philippine address data right now.',
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingRegions(false);
        }
      }
    };

    loadRegions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadProvinceOptions = async () => {
      if (!formData.region_code) {
        setIsLoadingProvinces(false);
        setProvinceOptions([]);
        return;
      }

      setIsLoadingProvinces(true);

      try {
        const nextProvinces = await provinces(formData.region_code);

        if (isMounted) {
          setProvinceOptions(nextProvinces);
        }
      } catch (error) {
        if (isMounted) {
          setFormError('Unable to load provinces right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingProvinces(false);
        }
      }
    };

    loadProvinceOptions();

    return () => {
      isMounted = false;
    };
  }, [formData.region_code]);

  useEffect(() => {
    let isMounted = true;

    const loadCityOptions = async () => {
      if (!formData.province_code) {
        setIsLoadingCities(false);
        setCityOptions([]);
        return;
      }

      setIsLoadingCities(true);

      try {
        const nextCities = await cities(formData.province_code);

        if (isMounted) {
          setCityOptions(nextCities);
        }
      } catch (error) {
        if (isMounted) {
          setFormError('Unable to load cities right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingCities(false);
        }
      }
    };

    loadCityOptions();

    return () => {
      isMounted = false;
    };
  }, [formData.province_code]);

  useEffect(() => {
    let isMounted = true;

    const loadBarangayOptions = async () => {
      if (!formData.city_code) {
        setIsLoadingBarangays(false);
        setBarangayOptions([]);
        return;
      }

      setIsLoadingBarangays(true);

      try {
        const nextBarangays = await barangays(formData.city_code);

        if (isMounted) {
          setBarangayOptions(nextBarangays);
        }
      } catch (error) {
        if (isMounted) {
          setFormError('Unable to load addresses right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingBarangays(false);
        }
      }
    };

    loadBarangayOptions();

    return () => {
      isMounted = false;
    };
  }, [formData.city_code]);

  useEffect(() => {
    let isMounted = true;
    const selectedAddress = formData.address;
    const selectedCity = formData.city;
    const selectedProvince = formData.province;

    const autoFillZipCode = async () => {
      if (!selectedAddress || !selectedCity || !selectedProvince || formData.zip_code) {
        return;
      }

      try {
        const nextZipCode = await getZipCodeForAddressSelection({
          address: selectedAddress,
          city: selectedCity,
          province: selectedProvince,
        });

        if (isMounted && nextZipCode) {
          setFormData((currentData) => {
            if (
              currentData.zip_code ||
              currentData.address !== selectedAddress ||
              currentData.city !== selectedCity ||
              currentData.province !== selectedProvince
            ) {
              return currentData;
            }

            return {
              ...currentData,
              zip_code: nextZipCode,
            };
          });
        }
      } catch (error) {
        // Leave the zip code editable when auto-fill data has no match.
      }
    };

    autoFillZipCode();

    return () => {
      isMounted = false;
    };
  }, [formData.address, formData.city, formData.province, formData.zip_code]);

  useEffect(() => {
    if (!isModalOpen || editingEmployeeId !== null) {
      return;
    }

    const nextEmployeeId = getNextEmployeeId(employees);

    setFormData((currentData) =>
      currentData.employee_id === nextEmployeeId
        ? currentData
        : {
            ...currentData,
            employee_id: nextEmployeeId,
          },
    );
  }, [employees, editingEmployeeId, isModalOpen]);

  const activeDivisions = useMemo(
    () => divisions.filter((division) => !division.is_archived),
    [divisions],
  );
  const selectedDivision = useMemo(() => {
    if (!divisionFilterValue) {
      return null;
    }

    const normalizedDivisionFilter = normalizeLookupValue(divisionFilterValue);

    return (
      activeDivisions.find((division) => String(division.id) === divisionFilterValue) ||
      divisions.find((division) => String(division.id) === divisionFilterValue) ||
      activeDivisions.find(
        (division) => normalizeLookupValue(division.name) === normalizedDivisionFilter,
      ) ||
      divisions.find(
        (division) => normalizeLookupValue(division.name) === normalizedDivisionFilter,
      ) ||
      null
    );
  }, [activeDivisions, divisions, divisionFilterValue]);
  const activeDesignations = useMemo(
    () => designations.filter((designation) => !designation.is_archived),
    [designations],
  );
  const designationOptions = useMemo(
    () =>
      activeDesignations.filter(
        (designation) =>
          !formData.division_id ||
          String(designation.division_id) === String(formData.division_id),
      ),
    [activeDesignations, formData.division_id],
  );
  const employeeSearchValue = useMemo(
    () => searchTerm.trim().toLowerCase(),
    [searchTerm],
  );
  const divisionFilterText = selectedDivision?.name || 'the selected division';
  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) => {
        const isArchived = Number(employee.is_archived) === 1;

        if (showArchived !== isArchived) {
          return false;
        }

        if (
          divisionFilterValue &&
          !matchesEmployeeDivisionFilter(employee, divisionFilterValue, selectedDivision?.name)
        ) {
          return false;
        }

        if (!employeeSearchValue) {
          return true;
        }

        return [
          employee.employee_id,
          employee.full_name,
          employee.email,
          employee.division,
          employee.designation,
          employee.status,
        ]
          .join(' ')
          .toLowerCase()
          .includes(employeeSearchValue);
      }),
    [divisionFilterValue, employeeSearchValue, employees, selectedDivision, showArchived],
  );
  const archivedEmployeesCount = useMemo(
    () => employees.filter((employee) => Number(employee.is_archived) === 1).length,
    [employees],
  );
  const usersByEmail = useMemo(
    () =>
      users.reduce((lookup, user) => {
        const normalizedEmail = normalizeLookupValue(user?.email);

        if (normalizedEmail && !lookup[normalizedEmail]) {
          lookup[normalizedEmail] = user;
        }

        return lookup;
      }, {}),
    [users],
  );
  const selectedPreviewEmployee = useMemo(() => {
    if (!previewEmployee) {
      return null;
    }

    return (
      employees.find(
        (employee) => String(employee.id) === String(previewEmployee.id),
      ) ?? previewEmployee
    );
  }, [employees, previewEmployee]);

  const resetForm = (nextEmployeeId = '') => {
    setFormData(createDefaultForm(nextEmployeeId));
    setEditingEmployeeId(null);
    setFormError('');
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };
  const clearDivisionFilter = useCallback(() => {
    navigate('/dashboard/employeemanagement');
  }, [navigate]);

  const getLinkedUserForEmployee = useCallback(
    (employee) => {
      const normalizedEmail = normalizeLookupValue(employee?.email);

      if (!normalizedEmail) {
        return null;
      }

      return usersByEmail[normalizedEmail] ?? null;
    },
    [usersByEmail],
  );

  const openAddModal = () => {
    resetForm(getNextEmployeeId(employees));
    setIsModalOpen(true);
  };
  const openPreviewModal = useCallback((employee) => {
    setPreviewEmployee(employee);
  }, []);
  const closePreviewModal = useCallback(() => {
    setPreviewEmployee(null);
  }, []);

  const reloadEmployees = useCallback(async () => {
    const nextEmployees = await fetchEmployeesFromApi();
    setEmployees(nextEmployees);
  }, []);

  const reloadUsers = useCallback(async () => {
    const nextUsers = await fetchUsersFromApi();
    setUsers(nextUsers);
  }, []);

  const handleCreateAccount = useCallback(
    async (employee) => {
      if (!canCreateAccounts) {
        await Swal.fire({
          confirmButtonColor: '#2563eb',
          confirmButtonText: 'OK',
          icon: 'info',
          text: 'Only admins can create employee accounts.',
          title: 'Access restricted',
        });
        return;
      }

      const existingUser = getLinkedUserForEmployee(employee);

      if (existingUser) {
        await Swal.fire({
          confirmButtonColor: '#2563eb',
          confirmButtonText: 'OK',
          icon: 'info',
          text: `${employee.full_name} already has an account with the ${existingUser.role} role.`,
          title: 'Account already exists',
        });
        return;
      }

      const suggestedRole = getSuggestedRoleForEmployee(employee);
      const roleOptionsHtml = ACCOUNT_ROLE_OPTIONS.map(
        (option) =>
          `<option value="${escapeHtml(option.value)}"${option.value === suggestedRole ? ' selected' : ''}>${escapeHtml(option.label)}</option>`,
      ).join('');

      const confirmation = await Swal.fire({
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'Create account',
        html: `
          <p style="margin-bottom: 16px;">Select the role for <strong>${escapeHtml(employee.full_name)}</strong>:</p>
          <select id="swal-role-select" style="display: block; width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; outline: none; appearance: auto; background: #fff; cursor: pointer;">
            ${roleOptionsHtml}
          </select>
        `,
        customClass: {
          htmlContainer: 'swal-no-scroll',
        },
        focusConfirm: false,
        preConfirm: () => {
          const roleSelect = document.getElementById('swal-role-select');
          return roleSelect ? roleSelect.value : suggestedRole;
        },
        showCancelButton: true,
        title: 'Create employee account',
      });

      if (!confirmation.isConfirmed) {
        return;
      }

      const selectedRole = confirmation.value;
      const accountPayload = buildAccountPayload(employee, users, selectedRole);

      setPageError('');
      setIsCreatingAccount(true);

      try {
        const response = await api.post('/users.php', accountPayload);
        const emailSent = response?.data?.email_sent === true;
        await reloadUsers();
        await Swal.fire({
          confirmButtonColor: '#16a34a',
          confirmButtonText: 'OK',
          html: `
            <p>Account created successfully.</p>
            <p><strong>Username:</strong> ${escapeHtml(accountPayload.username)}</p>
            <p><strong>Role:</strong> ${escapeHtml(accountPayload.role)}</p>
            <p><strong>Temporary password:</strong> ${escapeHtml(accountPayload.password)}</p>
            <div style="margin-top: 16px; padding: 12px; border-radius: 8px; font-size: 13px; ${
              emailSent
                ? 'background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534;'
                : 'background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412;'
            }">
              ${
                emailSent
                  ? '✅ Account details have been sent to the employee\'s email.'
                  : '⚠️ Email notification could not be sent. Please share the credentials manually.'
              }
            </div>
          `,
          icon: 'success',
          title: 'Account created',
        });
      } catch (error) {
        setPageError(
          getRequestErrorMessage(error, 'Unable to create the account right now.'),
        );
      } finally {
        setIsCreatingAccount(false);
      }
    },
    [canCreateAccounts, getLinkedUserForEmployee, reloadUsers, users],
  );

  const openEditModal = useCallback(async (employee) => {
    setFormError('');

    try {
      const addressSelection = await resolveAddressSelection({
        address: employee.address,
        city: employee.city,
        province: employee.province,
      });

      setFormData({
        address: normalizeFormValue(employee.address),
        barangay_code: addressSelection.barangayCode,
        basic_salary: normalizeFormValue(employee.basic_salary),
        blood_type: normalizeFormValue(employee.blood_type),
        city: normalizeFormValue(employee.city),
        city_code: addressSelection.cityCode,
        civil_status: normalizeFormValue(employee.civil_status),
        date_hired: normalizeFormValue(employee.date_hired),
        date_of_birth: normalizeFormValue(employee.date_of_birth),
        designation_id: normalizeFormValue(employee.designation_id),
        division_id: normalizeFormValue(employee.division_id),
        e_signature: normalizeFormValue(employee.e_signature),
        email: normalizeFormValue(employee.email),
        emp_gsis_id_no: normalizeFormValue(employee.emp_gsis_id_no),
        emp_pagibig_id_no: normalizeFormValue(employee.emp_pagibig_id_no),
        emp_philhealth_id_no: normalizeFormValue(employee.emp_philhealth_id_no),
        employee_id: normalizeFormValue(employee.employee_id),
        employment_status: normalizeEmploymentStatusOptionValue(employee.employment_status),
        first_name: normalizeFormValue(employee.first_name),
        gender: normalizeFormValue(employee.gender),
        height: normalizeHeightSelection(employee.height),
        last_name: normalizeFormValue(employee.last_name),
        middle_name: normalizeFormValue(employee.middle_name),
        phone: normalizeFormValue(employee.phone),
        profile_image: normalizeFormValue(employee.profile_image),
        province: normalizeFormValue(employee.province),
        province_code: addressSelection.provinceCode,
        pwd: Number(employee.pwd) === 1 ? '1' : '0',
        region_code: addressSelection.regionCode,
        salary_rate: normalizeSelectOptionValue(employee.salary_rate, SALARY_RATE_OPTIONS),
        status: normalizeFormValue(employee.status) || 'Active',
        tin_no: normalizeFormValue(employee.tin_no),
        weight: normalizeWeightSelection(employee.weight),
        zip_code: normalizeFormValue(employee.zip_code),
      });
      setEditingEmployeeId(employee.id);
      setIsModalOpen(true);
    } catch (error) {
      setPageError('Unable to open the employee form right now.');
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employee_id') {
      return;
    }

    const nextValue = sanitizeFormInput(name, value);

    setFormData((currentData) => {
      const nextData = {
        ...currentData,
        [name]: nextValue,
      };

      if (
        name === 'division_id' &&
        nextData.designation_id &&
        !activeDesignations.some(
          (designation) =>
            String(designation.id) === String(nextData.designation_id) &&
            String(designation.division_id) === String(value),
        )
      ) {
        nextData.designation_id = '';
      }

      return nextData;
    });
    setFormError('');
  };

  const handleRegionChange = (event) => {
    const nextRegionCode = event.target.value;

    setFormData((currentData) => ({
      ...currentData,
      address: '',
      barangay_code: '',
      city: '',
      city_code: '',
      province: '',
      province_code: '',
      region_code: nextRegionCode,
      zip_code: '',
    }));
    setFormError('');
  };

  const handleProvinceChange = (event) => {
    const nextProvinceCode = event.target.value;
    const selectedProvince = provinceOptions.find(
      (province) => province.province_code === nextProvinceCode,
    );

    setFormData((currentData) => ({
      ...currentData,
      address: '',
      barangay_code: '',
      city: '',
      city_code: '',
      province: selectedProvince?.province_name ?? '',
      province_code: nextProvinceCode,
      zip_code: '',
    }));
    setFormError('');
  };

  const handleCityChange = (event) => {
    const nextCityCode = event.target.value;
    const selectedCity = cityOptions.find((city) => city.city_code === nextCityCode);

    setFormData((currentData) => ({
      ...currentData,
      address: '',
      barangay_code: '',
      city: selectedCity?.city_name ?? '',
      city_code: nextCityCode,
      zip_code: '',
    }));
    setFormError('');
  };

  const handleBarangayChange = (event) => {
    const nextBarangayCode = event.target.value;
    const selectedBarangay = barangayOptions.find(
      (barangay) => barangay.brgy_code === nextBarangayCode,
    );

    setFormData((currentData) => ({
      ...currentData,
      address: selectedBarangay?.brgy_name ?? '',
      barangay_code: nextBarangayCode,
      zip_code: '',
    }));
    setFormError('');
  };

  const handleArchive = useCallback(
    async (employee) => {
      const confirmation = await Swal.fire({
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#d97706',
        confirmButtonText: 'Archive',
        icon: 'warning',
        showCancelButton: true,
        text: `Archive ${employee.full_name}?`,
        title: 'Archive employee',
      });

      if (!confirmation.isConfirmed) {
        return;
      }

      setProcessingEmployeeId(employee.id);
      setPageError('');

      try {
        await api.put(`/employees.php?id=${employee.id}`, {
          isArchived: true,
        });
        await reloadEmployees();
        await Swal.fire({
          icon: 'success',
          position: 'top-end',
          padding: '0.75rem 1rem',
          showConfirmButton: false,
          timer: 1800,
          timerProgressBar: true,
          toast: true,
          title: 'Employee archived',
          width: '18rem',
        });
      } catch (error) {
        setPageError(
          getRequestErrorMessage(error, 'Unable to archive the employee right now.'),
        );
      } finally {
        setProcessingEmployeeId(null);
      }
    },
    [reloadEmployees],
  );

  const handleRestore = useCallback(
    async (employee) => {
      setProcessingEmployeeId(employee.id);
      setPageError('');

      try {
        await api.put(`/employees.php?id=${employee.id}`, {
          isArchived: false,
        });
        await reloadEmployees();
        await Swal.fire({
          icon: 'success',
          position: 'top-end',
          padding: '0.75rem 1rem',
          showConfirmButton: false,
          timer: 1800,
          timerProgressBar: true,
          toast: true,
          title: 'Employee restored',
          width: '18rem',
        });
      } catch (error) {
        setPageError(
          getRequestErrorMessage(error, 'Unable to restore the employee right now.'),
        );
      } finally {
        setProcessingEmployeeId(null);
      }
    },
    [reloadEmployees],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextEmployee = {
      address: formData.address.trim(),
      basic_salary: formData.basic_salary.trim(),
      blood_type: formData.blood_type.trim(),
      city: formData.city.trim(),
      civil_status: formData.civil_status.trim(),
      date_hired: formData.date_hired,
      date_of_birth: formData.date_of_birth,
      designation_id: formData.designation_id,
      division_id: formData.division_id,
      e_signature: formData.e_signature.trim(),
      email: formData.email.trim(),
      emp_gsis_id_no: formData.emp_gsis_id_no.trim(),
      emp_pagibig_id_no: formData.emp_pagibig_id_no.trim(),
      emp_philhealth_id_no: formData.emp_philhealth_id_no.trim(),
      employee_id: formData.employee_id.trim(),
      employment_status: formData.employment_status.trim(),
      first_name: formData.first_name.trim(),
      gender: formData.gender.trim(),
      height: formData.height.trim(),
      last_name: formData.last_name.trim(),
      middle_name: formData.middle_name.trim(),
      phone: formData.phone.trim(),
      profile_image: formData.profile_image.trim(),
      province: formData.province.trim(),
      pwd: formData.pwd === '1',
      salary_rate: formData.salary_rate.trim(),
      status: formData.status.trim() || 'Active',
      tin_no: formData.tin_no.trim(),
      weight: formData.weight.trim(),
      zip_code: formData.zip_code.trim(),
    };

    if (!nextEmployee.employee_id) {
      await showEmployeeFormAlert(
        'Unable to generate an employee ID right now. Please close the form and try again.',
      );
      return;
    }

    if (!nextEmployee.first_name) {
      await showEmployeeFormAlert('First name is required.');
      return;
    }

    if (!nextEmployee.last_name) {
      await showEmployeeFormAlert('Last name is required.');
      return;
    }

    if (!nextEmployee.date_of_birth) {
      await showEmployeeFormAlert('Date of birth is required.');
      return;
    }

    if (!nextEmployee.email) {
      await showEmployeeFormAlert('Email is required.');
      return;
    }

    if (!nextEmployee.phone) {
      await showEmployeeFormAlert('Phone number is required.');
      return;
    }

    if (!nextEmployee.division_id) {
      await showEmployeeFormAlert('Division is required.');
      return;
    }

    if (!nextEmployee.designation_id) {
      await showEmployeeFormAlert('Designation is required.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(nextEmployee.email)) {
      await showEmployeeFormAlert('Please enter a valid email address.');
      return;
    }

    const dateOfBirthValidationMessage = getDateOfBirthValidationMessage(
      nextEmployee.date_of_birth,
    );

    if (dateOfBirthValidationMessage) {
      await showEmployeeFormAlert(dateOfBirthValidationMessage);
      return;
    }

    const phoneValidationMessage = getPhoneValidationMessage(nextEmployee.phone);

    if (phoneValidationMessage) {
      await showEmployeeFormAlert(phoneValidationMessage);
      return;
    }

    if (
      nextEmployee.salary_rate &&
      !SALARY_RATE_OPTIONS.includes(nextEmployee.salary_rate)
    ) {
      await showEmployeeFormAlert('Please select a valid salary rate.');
      return;
    }

    if (
      nextEmployee.employment_status &&
      !EMPLOYMENT_STATUS_OPTIONS.includes(nextEmployee.employment_status)
    ) {
      await showEmployeeFormAlert('Please select a valid employment status.');
      return;
    }

    if (nextEmployee.basic_salary && Number.isNaN(Number(nextEmployee.basic_salary))) {
      await showEmployeeFormAlert('Please enter a valid basic salary.');
      return;
    }

    if (nextEmployee.height && Number.isNaN(Number(nextEmployee.height))) {
      await showEmployeeFormAlert('Please enter a valid height.');
      return;
    }

    if (nextEmployee.weight && Number.isNaN(Number(nextEmployee.weight))) {
      await showEmployeeFormAlert('Please enter a valid weight.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      if (editingEmployeeId !== null) {
        await api.put(`/employees.php?id=${editingEmployeeId}`, nextEmployee);
      } else {
        await api.post('/employees.php', nextEmployee);
      }

      await reloadEmployees();
      closeModal();
    } catch (error) {
      await showEmployeeFormAlert(
        getRequestErrorMessage(error, 'Unable to save the employee right now.'),
        'error',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const employeeTableContent = useMemo(() => {
    if (isLoading) {
      return <div className="user-management-empty">Loading employees...</div>;
    }

    if (filteredEmployees.length === 0) {
      return (
        <div className="user-management-empty">
          {employeeSearchValue
            ? `No ${showArchived ? 'archived employees' : 'employees'}${
                divisionFilterValue ? ` in ${divisionFilterText}` : ''
              } matched your search.`
            : divisionFilterValue
              ? `No ${showArchived ? 'archived employees' : 'employees'} found in ${divisionFilterText}.`
              : showArchived
              ? 'No archived employees yet.'
              : 'No employees added yet.'}
        </div>
      );
    }

    return filteredEmployees.map((employee, index) => {
      const linkedUser =
        usersByEmail[normalizeLookupValue(employee?.email)] ?? null;
      const createAccountTitle = linkedUser
        ? `${employee.full_name} already has a ${linkedUser.role} account.`
        : 'Create a login account for this employee.';

      return (
        <div className="employee-management-row" key={employee.id}>
          <span>{index + 1}</span>
          <span>{employee.employee_id}</span>
          <span>{employee.full_name}</span>
          <span>{employee.division}</span>
          <span>{employee.designation}</span>
          <span>{employee.email}</span>
          <span
            className={`user-status-pill user-status-${employee.status.toLowerCase()}`}
          >
            {employee.status}
          </span>
          <div className="user-management-actions">
            {showArchived ? (
              <>
                <button
                  aria-label="View employee"
                  className="user-action-button employee-row-action-button"
                  disabled={isSaving || isCreatingAccount || processingEmployeeId === employee.id}
                  onClick={() => openPreviewModal(employee)}
                  title="View employee"
                  type="button"
                >
                  <Eye size={20} strokeWidth={2.3} />
                </button>

                <button
                  aria-label={processingEmployeeId === employee.id ? 'Restoring employee' : 'Restore employee'}
                  className="user-action-button user-action-restore employee-row-action-button"
                  disabled={isSaving || isCreatingAccount || processingEmployeeId === employee.id}
                  onClick={() => handleRestore(employee)}
                  title={processingEmployeeId === employee.id ? 'Restoring employee' : 'Restore employee'}
                  type="button"
                >
                  <ArchiveRestore size={20} strokeWidth={2.3} />
                </button>
              </>
            ) : (
              <>
                <button
                  aria-label="View employee"
                  className="user-action-button employee-row-action-button"
                  disabled={isSaving || isCreatingAccount || processingEmployeeId === employee.id}
                  onClick={() => openPreviewModal(employee)}
                  title="View employee"
                  type="button"
                >
                  <Eye size={20} strokeWidth={2.3} />
                </button>

                <button
                  aria-label="Edit employee"
                  className="user-action-button employee-row-action-button"
                  disabled={isSaving || isCreatingAccount || processingEmployeeId === employee.id}
                  onClick={() => openEditModal(employee)}
                  title="Edit employee"
                  type="button"
                >
                  <Pencil size={20} strokeWidth={2.3} />
                </button>

                {canCreateAccounts ? (
                  <button
                    aria-label={linkedUser ? `${linkedUser.role} account already exists` : 'Create account'}
                    className="user-action-button employee-row-action-button"
                    disabled={
                      isSaving ||
                      isCreatingAccount ||
                      processingEmployeeId === employee.id ||
                      Boolean(linkedUser)
                    }
                    onClick={() => handleCreateAccount(employee)}
                    title={createAccountTitle}
                    type="button"
                  >
                    <UserPlus size={20} strokeWidth={2.3} />
                  </button>
                ) : null}

                <button
                  aria-label={processingEmployeeId === employee.id ? 'Archiving employee' : 'Archive employee'}
                  className="user-action-button settings-action-archive employee-row-action-button"
                  disabled={isSaving || isCreatingAccount || processingEmployeeId === employee.id}
                  onClick={() => handleArchive(employee)}
                  title={processingEmployeeId === employee.id ? 'Archiving employee' : 'Archive employee'}
                  type="button"
                >
                  <Archive size={20} strokeWidth={2.3} />
                </button>
              </>
            )}
          </div>
        </div>
      );
    });
  }, [
    canCreateAccounts,
    employeeSearchValue,
    filteredEmployees,
    handleArchive,
    handleCreateAccount,
    handleRestore,
    isCreatingAccount,
    isLoading,
    isSaving,
    openPreviewModal,
    openEditModal,
    processingEmployeeId,
    showArchived,
    usersByEmail,
    divisionFilterText,
    divisionFilterValue,
  ]);

  return (
    <section className="employee-management-page">
      <h2 className="user-management-title">Employee Management</h2>

      <div className="user-management-toolbar">
        <div className="user-management-search">
          <Search size={16} strokeWidth={2.2} />
          <input
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={
              divisionFilterValue
                ? `${showArchived ? 'Search archived employees' : 'Search employees'} in ${divisionFilterText}...`
                : showArchived
                  ? 'Search archived employees...'
                  : 'Search employees...'
            }
            type="text"
            value={searchTerm}
          />
        </div>

        <div className="user-management-toolbar-actions">
          <button
            className={`user-action-button user-archive-toggle${showArchived ? ' is-active' : ''}`}
            onClick={() => setShowArchived((currentValue) => !currentValue)}
            type="button"
          >
            <Archive size={16} strokeWidth={2.2} />
            <span>
              {showArchived ? 'Active Employees' : `Archived (${archivedEmployeesCount})`}
            </span>
          </button>

          {!showArchived ? (
            <button className="user-management-add" onClick={openAddModal} type="button">
              <UserPlus size={16} strokeWidth={2.2} />
              <span>Add employee</span>
            </button>
          ) : null}
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      {divisionFilterValue ? (
        <section className="employee-management-filter-banner">
          <div className="employee-management-filter-copy">
            <p className="dashboard-card-label">Division Filter</p>
            <strong>{selectedDivision?.name || 'Division filter applied'}</strong>
            <span>
              {selectedDivision
                ? 'Showing employee records assigned to this division.'
                : 'Showing employee records filtered from the division directory.'}
            </span>
          </div>

          <button
            className="user-action-button employee-management-filter-clear"
            onClick={clearDivisionFilter}
            type="button"
          >
            <X size={14} strokeWidth={2.2} />
            <span>Clear filter</span>
          </button>
        </section>
      ) : null}

      <section className="employee-management-table-card">
        <div className="user-management-table-scroll">
          <div className="employee-management-table">
            <div className="employee-management-row employee-management-row-head">
              <span>#</span>
              <span>Employee ID</span>
              <span>Name</span>
              <span>Division</span>
              <span>Designation</span>
              <span>Email</span>
              <span>Status</span>
              <span>Actions</span>
            </div>

            {employeeTableContent}
          </div>
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal employee-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Employee Form</p>
                <h3>{editingEmployeeId !== null ? 'Edit employee' : 'Add employee'}</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form employee-modal-form" noValidate onSubmit={handleSubmit}>
              <section
                aria-labelledby="employee-personal-information-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-personal-information-title">
                    Personal Information
                  </h4>
                  <p className="employee-form-section-copy">
                    Core employee identity and profile details.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-employee-id">
                {renderFieldLabel('Employee ID', true)}
                <input
                  id="employee-employee-id"
                  name="employee_id"
                  placeholder="Generated automatically"
                  readOnly
                  required
                  type="text"
                  value={formData.employee_id}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-first-name">
                {renderFieldLabel('First Name', true)}
                <input
                  id="employee-first-name"
                  name="first_name"
                  onChange={handleChange}
                  placeholder="Enter first name"
                  required
                  type="text"
                  value={formData.first_name}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-middle-name">
                <span>Middle Name</span>
                <input
                  id="employee-middle-name"
                  name="middle_name"
                  onChange={handleChange}
                  placeholder="Enter middle name"
                  type="text"
                  value={formData.middle_name}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-last-name">
                {renderFieldLabel('Last Name', true)}
                <input
                  id="employee-last-name"
                  name="last_name"
                  onChange={handleChange}
                  placeholder="Enter last name"
                  required
                  type="text"
                  value={formData.last_name}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-date-of-birth">
                {renderFieldLabel('Date of Birth', true)}
                <input
                  id="employee-date-of-birth"
                  name="date_of_birth"
                  onChange={handleChange}
                  required
                  type="date"
                  value={formData.date_of_birth}
                />
              </label>

              </section>

              <section aria-labelledby="employee-address-title" className="employee-form-section">
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-address-title">
                    Address Information
                  </h4>
                  <p className="employee-form-section-copy">
                    Region, province, city, and barangay details.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-region">
                {renderFieldLabel('Region')}
                <select
                  id="employee-region"
                  onChange={handleRegionChange}
                  value={formData.region_code}
                >
                  <option value="">
                    {isLoadingRegions ? 'Loading regions...' : 'Select region'}
                  </option>
                  {regionOptions.map((region) => (
                    <option key={region.region_code} value={region.region_code}>
                      {region.region_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-province">
                {renderFieldLabel('Province')}
                <select
                  disabled={!formData.region_code}
                  id="employee-province"
                  onChange={handleProvinceChange}
                  value={formData.province_code}
                >
                  <option value="">
                    {!formData.region_code
                      ? 'Select region first'
                      : isLoadingProvinces
                        ? 'Loading provinces...'
                        : 'Select province'}
                  </option>
                  {provinceOptions.map((province) => (
                    <option key={province.province_code} value={province.province_code}>
                      {province.province_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-city">
                {renderFieldLabel('City / Municipality')}
                <select
                  disabled={!formData.province_code}
                  id="employee-city"
                  onChange={handleCityChange}
                  value={formData.city_code}
                >
                  <option value="">
                    {!formData.province_code
                      ? 'Select province first'
                      : isLoadingCities
                        ? 'Loading cities...'
                        : 'Select city / municipality'}
                  </option>
                  {cityOptions.map((city) => (
                    <option key={city.city_code} value={city.city_code}>
                      {city.city_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field employee-modal-field-wide" htmlFor="employee-address">
                {renderFieldLabel('Address')}
                <select
                  disabled={!formData.city_code}
                  id="employee-address"
                  onChange={handleBarangayChange}
                  value={formData.barangay_code}
                >
                  <option value="">
                    {!formData.city_code
                      ? 'Select city first'
                      : isLoadingBarangays
                        ? 'Loading addresses...'
                        : 'Select barangay'}
                  </option>
                  {barangayOptions.map((barangay) => (
                    <option key={barangay.brgy_code} value={barangay.brgy_code}>
                      {barangay.brgy_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-zip-code">
                {renderFieldLabel('Zip Code')}
                <input
                  id="employee-zip-code"
                  inputMode="numeric"
                  maxLength={4}
                  name="zip_code"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter zip code"
                  type="text"
                  value={formData.zip_code}
                />
              </label>

              </section>

              <section
                aria-labelledby="employee-contact-information-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-contact-information-title">
                    Contact Information
                  </h4>
                  <p className="employee-form-section-copy">
                    Communication details and quick profile fields.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-gender">
                {renderFieldLabel('Gender')}
                <select
                  id="employee-gender"
                  name="gender"
                  onChange={handleChange}
                  value={formData.gender}
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-email">
                {renderFieldLabel('Email', true)}
                <input
                  autoComplete="email"
                  id="employee-email"
                  name="email"
                  onChange={handleChange}
                  placeholder="Enter email address"
                  required
                  type="email"
                  value={formData.email}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-phone">
                {renderFieldLabel('Phone', true)}
                <input
                  id="employee-phone"
                  inputMode="numeric"
                  maxLength={11}
                  minLength={11}
                  name="phone"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter phone number"
                  required
                  type="text"
                  value={formData.phone}
                />
              </label>

              </section>

              <section
                aria-labelledby="employee-employment-information-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4
                    className="employee-form-section-title"
                    id="employee-employment-information-title"
                  >
                    Employment Information
                  </h4>
                  <p className="employee-form-section-copy">
                    Division and role assignment details.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-division">
                {renderFieldLabel('Division', true)}
                <select
                  id="employee-division"
                  name="division_id"
                  onChange={handleChange}
                  required
                  value={formData.division_id}
                >
                  <option value="">Select division</option>
                  {activeDivisions.map((division) => (
                    <option key={division.id} value={division.id}>
                      {division.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-designation">
                {renderFieldLabel('Designation', true)}
                <select
                  disabled={!formData.division_id}
                  id="employee-designation"
                  name="designation_id"
                  onChange={handleChange}
                  required
                  value={formData.designation_id}
                >
                  <option value="">Select designation</option>
                  {designationOptions.map((designation) => (
                    <option key={designation.id} value={designation.id}>
                      {designation.name}
                    </option>
                  ))}
                </select>
              </label>

              </section>

              <section
                aria-labelledby="employee-payroll-information-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-payroll-information-title">
                    Payroll Information
                  </h4>
                  <p className="employee-form-section-copy">
                    Salary and work status details used for payroll processing.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-basic-salary">
                {renderFieldLabel('Basic Salary')}
                <input
                  id="employee-basic-salary"
                  name="basic_salary"
                  onChange={handleChange}
                  placeholder="Enter basic salary"
                  step="0.01"
                  type="number"
                  value={formData.basic_salary}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-salary-rate">
                {renderFieldLabel('Salary Rate')}
                <select
                  id="employee-salary-rate"
                  name="salary_rate"
                  onChange={handleChange}
                  value={formData.salary_rate}
                >
                  <option value="">Select salary rate</option>
                  {SALARY_RATE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-date-hired">
                {renderFieldLabel('Date Hired')}
                <input
                  id="employee-date-hired"
                  name="date_hired"
                  onChange={handleChange}
                  type="date"
                  value={formData.date_hired}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-employment-status">
                {renderFieldLabel('Employment Status')}
                <select
                  id="employee-employment-status"
                  name="employment_status"
                  onChange={handleChange}
                  value={formData.employment_status}
                >
                  <option value="">Select employment status</option>
                  {EMPLOYMENT_STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              </section>

              <section
                aria-labelledby="employee-additional-information-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-additional-information-title">
                    Additional Personal Details
                  </h4>
                  <p className="employee-form-section-copy">
                    Supplemental employee profile information.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-pwd">
                {renderFieldLabel('PWD')}
                <select
                  id="employee-pwd"
                  name="pwd"
                  onChange={handleChange}
                  value={formData.pwd}
                >
                  <option value="0">No</option>
                  <option value="1">Yes</option>
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-civil-status">
                {renderFieldLabel('Civil Status')}
                <select
                  id="employee-civil-status"
                  name="civil_status"
                  onChange={handleChange}
                  value={formData.civil_status}
                >
                  <option value="">Select civil status</option>
                  {CIVIL_STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-height">
                {renderFieldLabel('Height')}
                <select
                  id="employee-height"
                  name="height"
                  onChange={handleChange}
                  value={formData.height}
                >
                  <option value="">Select height</option>
                  {!HEIGHT_OPTION_VALUES.has(formData.height) && formData.height ? (
                    <option value={formData.height}>{`Current saved value (${formData.height})`}</option>
                  ) : null}
                  <optgroup label="Centimeters">{HEIGHT_CENTIMETER_OPTION_ELEMENTS}</optgroup>
                  <optgroup label="Feet">{HEIGHT_FEET_OPTION_ELEMENTS}</optgroup>
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-weight">
                {renderFieldLabel('Weight')}
                <select
                  id="employee-weight"
                  name="weight"
                  onChange={handleChange}
                  value={formData.weight}
                >
                  <option value="">Select weight</option>
                  {!WEIGHT_OPTION_VALUES.has(formData.weight) && formData.weight ? (
                    <option value={formData.weight}>{`Current saved value (${formData.weight})`}</option>
                  ) : null}
                  {WEIGHT_OPTION_ELEMENTS}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="employee-blood-type">
                {renderFieldLabel('Blood Type')}
                <select
                  id="employee-blood-type"
                  name="blood_type"
                  onChange={handleChange}
                  value={formData.blood_type}
                >
                  <option value="">Select blood type</option>
                  {BLOOD_TYPE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              </section>

              <section
                aria-labelledby="employee-government-ids-title"
                className="employee-form-section"
              >
                <div className="employee-form-section-head">
                  <h4 className="employee-form-section-title" id="employee-government-ids-title">
                    Government IDs
                  </h4>
                  <p className="employee-form-section-copy">
                    Contribution and tax identification numbers.
                  </p>
                </div>

              <label className="user-modal-field" htmlFor="employee-gsis">
                {renderFieldLabel('GSIS ID No.')}
                <input
                  id="employee-gsis"
                  inputMode="numeric"
                  maxLength={11}
                  name="emp_gsis_id_no"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter GSIS ID no."
                  type="text"
                  value={formData.emp_gsis_id_no}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-pagibig">
                {renderFieldLabel('Pag-IBIG ID No.')}
                <input
                  id="employee-pagibig"
                  inputMode="numeric"
                  maxLength={11}
                  name="emp_pagibig_id_no"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter Pag-IBIG ID no."
                  type="text"
                  value={formData.emp_pagibig_id_no}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-philhealth">
                {renderFieldLabel('PhilHealth ID No.')}
                <input
                  id="employee-philhealth"
                  inputMode="numeric"
                  maxLength={11}
                  name="emp_philhealth_id_no"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter PhilHealth ID no."
                  type="text"
                  value={formData.emp_philhealth_id_no}
                />
              </label>

              <label className="user-modal-field" htmlFor="employee-tin">
                {renderFieldLabel('TIN No.')}
                <input
                  id="employee-tin"
                  inputMode="numeric"
                  maxLength={11}
                  name="tin_no"
                  onChange={handleChange}
                  pattern="[0-9]*"
                  placeholder="Enter TIN no."
                  type="text"
                  value={formData.tin_no}
                />
              </label>

              </section>

              {formError ? <p className="auth-error employee-modal-error">{formError}</p> : null}

              <div className="user-modal-actions employee-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving
                    ? editingEmployeeId !== null
                      ? 'Saving...'
                      : 'Adding...'
                    : editingEmployeeId !== null
                      ? 'Save changes'
                      : 'Add employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {selectedPreviewEmployee ? (
        <EmployeeProfilePreviewModal
          employee={selectedPreviewEmployee}
          linkedUser={getLinkedUserForEmployee(selectedPreviewEmployee)}
          onClose={closePreviewModal}
        />
      ) : null}
    </section>
  );
}
