import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LayoutDashboard, Users } from 'lucide-react';

const defaultMenuItems = [
  { icon: LayoutDashboard, label: 'Dashboard' },
  { icon: Users, label: 'User Management' },
];

function hasActiveDescendant(item, activeItem) {
  return (
    item.children?.some(
      (child) => child.label === activeItem || hasActiveDescendant(child, activeItem),
    ) ?? false
  );
}

function getOpenState(items, activeItem) {
  return items.reduce((state, item) => {
    if (item.children?.length) {
      state[item.label] = hasActiveDescendant(item, activeItem);
    }

    return state;
  }, {});
}

export default function Sidebar({
  activeItem = 'Dashboard',
  ariaLabel = 'Dashboard sidebar',
  collapsed = false,
  footerContent = null,
  items = defaultMenuItems,
  isMobileOpen = false,
  onClose,
  onSelect,
  sectionTitle = 'Admin Dashboard',
}) {
  const logoImage = `${process.env.PUBLIC_URL}/MGB-logo.png`;
  const [openItems, setOpenItems] = useState(() => getOpenState(items, activeItem));

  useEffect(() => {
    setOpenItems((currentState) => {
      const nextState = { ...currentState };
      let hasChanged = false;

      items.forEach((item) => {
        if (!item.children?.length) {
          return;
        }

        const shouldBeOpen = hasActiveDescendant(item, activeItem);

        if (!(item.label in nextState)) {
          nextState[item.label] = shouldBeOpen;
          hasChanged = true;
          return;
        }

        if (shouldBeOpen && !nextState[item.label]) {
          nextState[item.label] = true;
          hasChanged = true;
        }
      });

      return hasChanged ? nextState : currentState;
    });
  }, [activeItem, items]);

  const handleToggle = (label) => {
    setOpenItems((currentState) => ({
      ...currentState,
      [label]: !currentState[label],
    }));
  };

  const handleSelect = (item) => {
    onSelect?.(item);
    onClose?.();
  };

  return (
    <>
      <button
        aria-hidden={!isMobileOpen}
        className={`sidebar-backdrop${isMobileOpen ? ' is-visible' : ''}`}
        onClick={onClose}
        tabIndex={isMobileOpen ? 0 : -1}
        type="button"
      />

      <aside
        className={`sidebar${collapsed ? ' is-collapsed' : ''}${
          isMobileOpen ? ' is-mobile-open' : ''
        }`}
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo-wrap">
            <img alt="MGB logo" className="sidebar-brand-logo" src={logoImage} />
          </div>
        </div>

        <div className="sidebar-section-title">{sectionTitle}</div>

        <nav className="sidebar-nav" aria-label={ariaLabel}>
          {items.map((item, index) => {
            const hasChildren = item.children?.length > 0;
            const isChildActive = hasActiveDescendant(item, activeItem);
            const isActive = item.label === activeItem || isChildActive;
            const Icon = item.icon;
            const isOpen = openItems[item.label];
            const previousGroup = items[index - 1]?.group ?? '';
            const shouldRenderGroupLabel = item.group && item.group !== previousGroup;
            const submenuId = `sidebar-submenu-${item.label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')}`;

            return (
              <React.Fragment key={item.label}>
                {shouldRenderGroupLabel ? (
                  <div className="sidebar-subheader">{item.group}</div>
                ) : null}

                {hasChildren ? (
                  <>
                    <button
                      aria-label={item.label}
                      aria-controls={submenuId}
                      aria-expanded={isOpen ? 'true' : 'false'}
                      className={`sidebar-link sidebar-link-parent${
                        isActive ? ' is-active' : ''
                      }${isOpen ? ' is-expanded' : ''}`}
                      onClick={() => handleToggle(item.label)}
                      title={collapsed ? item.label : undefined}
                      type="button"
                    >
                      <span className="sidebar-link-main">
                        <Icon size={16} strokeWidth={2.2} />
                        <span className="sidebar-link-label">{item.label}</span>
                      </span>
                      <span className="sidebar-link-actions">
                        {item.endAdornment ? (
                          <span className="sidebar-link-adornment">{item.endAdornment}</span>
                        ) : null}
                        <ChevronDown
                          className="sidebar-link-chevron"
                          size={16}
                          strokeWidth={2.2}
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          animate={{ height: 'auto', opacity: 1, y: 0 }}
                          className="sidebar-submenu"
                          exit={{ height: 0, opacity: 0, y: -8 }}
                          id={submenuId}
                          initial={{ height: 0, opacity: 0, y: -8 }}
                          transition={{
                            duration: 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          <div className="sidebar-submenu-inner">
                            {item.children.map((child) => {
                              const ChildIcon = child.icon;
                              const isChildItemActive = child.label === activeItem;

                              return (
                                <button
                                  aria-label={child.label}
                                  className={`sidebar-sublink${
                                    isChildItemActive ? ' is-active' : ''
                                  }`}
                                  key={child.label}
                                  onClick={() => handleSelect(child)}
                                  title={collapsed ? child.label : undefined}
                                  type="button"
                                >
                                  <span className="sidebar-link-main">
                                    {ChildIcon ? (
                                      <ChildIcon size={14} strokeWidth={2.2} />
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className="sidebar-sublink-bullet"
                                      />
                                    )}
                                    <span className="sidebar-link-label">{child.label}</span>
                                  </span>
                                  {child.endAdornment ? (
                                    <span className="sidebar-link-adornment">
                                      {child.endAdornment}
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </>
                ) : (
                  <button
                    aria-label={item.label}
                    className={`sidebar-link${isActive ? ' is-active' : ''}`}
                    onClick={() => handleSelect(item)}
                    title={collapsed ? item.label : undefined}
                    type="button"
                  >
                    <span className="sidebar-link-main">
                      <Icon size={16} strokeWidth={2.2} />
                      <span className="sidebar-link-label">{item.label}</span>
                    </span>
                    {item.endAdornment ? (
                      <span className="sidebar-link-adornment">{item.endAdornment}</span>
                    ) : null}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {footerContent ? <div className="sidebar-footer">{footerContent}</div> : null}
      </aside>
    </>
  );
}
