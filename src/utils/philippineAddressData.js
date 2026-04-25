const ADDRESS_DATA_BASE_PATH = `${
  process.env.PUBLIC_URL || ''
}/data/philippines-addresses`;

const addressDataCache = new Map();

function normalizeLookupValue(value) {
  return String(value ?? '').trim().toLowerCase();
}

function normalizeLocationName(value) {
  return normalizeLookupValue(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(city of|municipality of)\b/g, ' ')
    .replace(/\bcpo\b/g, ' ')
    .replace(/\bsta\b/g, 'santa')
    .replace(/\bsto\b/g, 'santo')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadAddressFile(fileName) {
  if (!addressDataCache.has(fileName)) {
    addressDataCache.set(
      fileName,
      fetch(`${ADDRESS_DATA_BASE_PATH}/${fileName}.json`).then(async (response) => {
        if (!response.ok) {
          throw new Error(`Unable to load ${fileName} data.`);
        }

        return response.json();
      }),
    );
  }

  return addressDataCache.get(fileName);
}

function scoreZipLocationMatch(query, location) {
  if (!query || !location) {
    return 0;
  }

  if (query === location) {
    return 4;
  }

  if (location.includes(query)) {
    return 3;
  }

  if (query.includes(location)) {
    return 2;
  }

  const queryWords = query.split(' ');
  const locationWords = location.split(' ');
  const overlappingWordCount = queryWords.filter((word) =>
    locationWords.includes(word),
  ).length;

  return overlappingWordCount >= 2 ? 1 : 0;
}

async function findZipCodeByLocationName(locationName) {
  const normalizedQuery = normalizeLocationName(locationName);

  if (!normalizedQuery) {
    return '';
  }

  const zipCodeMap = await loadAddressFile('zipcodes');
  const entries = Object.entries(zipCodeMap ?? {});
  let bestMatch = null;

  entries.forEach(([zipCode, locations]) => {
    const locationList = Array.isArray(locations) ? locations : [locations];

    locationList.forEach((location) => {
      const normalizedLocation = normalizeLocationName(location);
      const score = scoreZipLocationMatch(normalizedQuery, normalizedLocation);

      if (!score) {
        return;
      }

      if (
        !bestMatch ||
        score > bestMatch.score ||
        (score === bestMatch.score && normalizedLocation.length < bestMatch.location.length)
      ) {
        bestMatch = {
          location: normalizedLocation,
          score,
          zipCode,
        };
      }
    });
  });

  return bestMatch?.zipCode ?? '';
}

export async function regions() {
  const data = await loadAddressFile('region');
  return Array.isArray(data) ? data : [];
}

export async function provinces(regionCode) {
  const data = await loadAddressFile('province');

  return Array.isArray(data)
    ? data.filter((province) => province.region_code === regionCode)
    : [];
}

export async function cities(provinceCode) {
  const data = await loadAddressFile('city');

  return Array.isArray(data)
    ? data.filter((city) => city.province_code === provinceCode)
    : [];
}

export async function barangays(cityCode) {
  const data = await loadAddressFile('barangay');

  return Array.isArray(data)
    ? data.filter((barangay) => barangay.city_code === cityCode)
    : [];
}

export async function resolveAddressSelection({
  address,
  city,
  province,
}) {
  const normalizedProvince = normalizeLookupValue(province);
  const normalizedCity = normalizeLookupValue(city);
  const normalizedAddress = normalizeLookupValue(address);

  if (!normalizedProvince && !normalizedCity && !normalizedAddress) {
    return {
      barangayCode: '',
      cityCode: '',
      provinceCode: '',
      regionCode: '',
    };
  }

  const allProvinces = await loadAddressFile('province');
  const matchedProvince = Array.isArray(allProvinces)
    ? allProvinces.find(
        (item) => normalizeLookupValue(item.province_name) === normalizedProvince,
      )
    : null;

  const provinceCode = matchedProvince?.province_code ?? '';
  const regionCode = matchedProvince?.region_code ?? '';

  const allCities = await loadAddressFile('city');
  const matchedCity =
    provinceCode && Array.isArray(allCities)
      ? allCities.find(
          (item) =>
            item.province_code === provinceCode &&
            normalizeLookupValue(item.city_name) === normalizedCity,
        )
      : null;

  const cityCode = matchedCity?.city_code ?? '';

  const allBarangays = await loadAddressFile('barangay');
  const matchedBarangay =
    cityCode && Array.isArray(allBarangays)
      ? allBarangays.find(
          (item) =>
            item.city_code === cityCode &&
            normalizeLookupValue(item.brgy_name) === normalizedAddress,
        )
      : null;

  return {
    barangayCode: matchedBarangay?.brgy_code ?? '',
    cityCode,
    provinceCode,
    regionCode,
  };
}

export async function getZipCodeForAddressSelection({
  address,
  city,
  province,
}) {
  const addressZipCode = await findZipCodeByLocationName(address);

  if (addressZipCode) {
    return addressZipCode;
  }

  const cityZipCode = await findZipCodeByLocationName(city);

  if (cityZipCode) {
    return cityZipCode;
  }

  return findZipCodeByLocationName(province);
}
