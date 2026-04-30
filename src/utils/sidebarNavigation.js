function flattenSidebarItems(items = []) {
  return items.flatMap((item) => [item, ...flattenSidebarItems(item.children)]);
}

function findSidebarAncestry(items = [], pathname, parents = []) {
  let bestMatch = [];

  items.forEach((item) => {
    const currentTrail = [...parents, item];
    const currentBestPathLength = bestMatch[bestMatch.length - 1]?.path?.length ?? -1;

    if (item.path && isSidebarPathActive(pathname, item.path)) {
      if (item.path.length > currentBestPathLength) {
        bestMatch = currentTrail;
      }
    }

    if (item.children?.length) {
      const childMatch = findSidebarAncestry(item.children, pathname, currentTrail);
      const childPathLength = childMatch[childMatch.length - 1]?.path?.length ?? -1;
      const nextBestPathLength = bestMatch[bestMatch.length - 1]?.path?.length ?? -1;

      if (childPathLength > nextBestPathLength) {
        bestMatch = childMatch;
      }
    }
  });

  return bestMatch;
}

export function isSidebarPathActive(pathname, itemPath) {
  if (!itemPath) {
    return false;
  }

  if (pathname === itemPath) {
    return true;
  }

  return pathname.startsWith(`${itemPath}/`);
}

export function getActiveSidebarLabel(items, pathname) {
  const matchingItem = flattenSidebarItems(items)
    .filter((item) => item.path)
    .sort((leftItem, rightItem) => rightItem.path.length - leftItem.path.length)
    .find((item) => isSidebarPathActive(pathname, item.path));

  return matchingItem?.label ?? items[0]?.label ?? '';
}

export function getSidebarPresentationOverride(pathname, search = '') {
  if (!pathname) {
    return null;
  }

  const searchParams = new URLSearchParams(search);

  if (searchParams.get('source') !== 'generate' || searchParams.get('view') !== 'sheet') {
    return null;
  }

  if (pathname === '/dashboard/payroll-history') {
    return {
      label: 'Create Payroll',
      path: '/dashboard/payroll',
    };
  }

  if (pathname === '/hrpage/payroll-history') {
    return {
      label: 'Generate Payroll',
      path: '/hrpage/payroll',
    };
  }

  return null;
}

export function navigateToSidebarItem(navigate, pathname, item) {
  if (!item?.path || item.path === pathname) {
    return;
  }

  navigate(item.path);
}

export function getBreadcrumbItems(items, pathname, options = {}) {
  const {
    homeLabel = 'Dashboard',
    homePath,
  } = options;
  const activeTrail = findSidebarAncestry(items, pathname);
  const breadcrumbs = [];

  if (homeLabel) {
    breadcrumbs.push({
      label: homeLabel,
      path: homePath ?? items[0]?.path ?? null,
    });
  }

  (Array.isArray(activeTrail) ? activeTrail : []).forEach((item, index) => {
    const isRootDuplicate =
      index === 0 &&
      breadcrumbs[0] &&
      breadcrumbs[0].label === item.label &&
      breadcrumbs[0].path === item.path;

    if (isRootDuplicate) {
      return;
    }

    const previousBreadcrumb = breadcrumbs[breadcrumbs.length - 1];

    if (previousBreadcrumb?.label === item.label) {
      breadcrumbs[breadcrumbs.length - 1] = {
        ...previousBreadcrumb,
        path: item.path ?? previousBreadcrumb.path,
      };
      return;
    }

    breadcrumbs.push({
      label: item.label,
      path: item.path ?? null,
    });
  });

  return breadcrumbs;
}
