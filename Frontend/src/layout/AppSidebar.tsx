"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import {
  ChevronDownIcon,
  HorizontaLDots,
} from "../icons/index";
import { canAccessPathForRole } from "../cmms/access";
import { getStoredUser } from "../cmms/auth";
import { NavItem, navItems } from "./navItems";

function filterNavItemsForRole(items: NavItem[], role: string | null) {
  return items
    .map((nav) => {
      if (nav.subItems) {
        const subItems = nav.subItems.filter((subItem) => canAccessPathForRole(role, subItem.path));
        return subItems.length ? { ...nav, subItems } : null;
      }

      return nav.path && canAccessPathForRole(role, nav.path) ? nav : null;
    })
    .filter((nav): nav is NavItem => Boolean(nav));
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [roleLoaded, setRoleLoaded] = useState(false);
  const visibleNavItems = useMemo(
    () => (roleLoaded ? filterNavItemsForRole(navItems, userRole) : []),
    [roleLoaded, userRole]
  );
  const isActive = (path: string) => path === pathname;
  const canShowSubmenu = isExpanded || isHovered || isMobileOpen;
  const activeSubmenuName =
    visibleNavItems.find((nav) =>
      nav.subItems?.some((subItem) => subItem.path === pathname)
    )?.name ?? null;
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(
    activeSubmenuName
  );

  useEffect(() => {
    setUserRole(getStoredUser()?.role ?? null);
    setRoleLoaded(true);
  }, []);

  useEffect(() => {
    setOpenSubmenu(activeSubmenuName);
  }, [activeSubmenuName]);

  const handleSubmenuToggle = (name: string) => {
    setOpenSubmenu((current) => (current === name ? null : name));
  };

  const renderMenuItems = (navItems: NavItem[]) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <>
              <button
                onClick={() => handleSubmenuToggle(nav.name)}
                className={`menu-item group ${openSubmenu === nav.name
                  ? "menu-item-active"
                  : "menu-item-inactive"
                  } cursor-pointer ${!isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "lg:justify-start"
                  }`}
              >
                <span
                  className={`${openSubmenu === nav.name
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                {canShowSubmenu && (
                  <span className={`menu-item-text`}>{nav.name}</span>
                )}
                {canShowSubmenu && (
                  <ChevronDownIcon
                    className={`ml-auto h-5 w-5 transition-transform duration-200 ${openSubmenu === nav.name
                      ? "rotate-180 text-brand-500"
                      : ""
                      }`}
                  />
                )}
              </button>

              {canShowSubmenu && (
                <div
                  className={`overflow-hidden transition-all duration-300 ${openSubmenu === nav.name ? "max-h-96" : "max-h-0"
                    }`}
                >
                  <ul className="mt-2 ml-9 space-y-1">
                    {nav.subItems.map((subItem) => (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.path}
                          className={`menu-dropdown-item ${isActive(subItem.path)
                            ? "menu-dropdown-item-active"
                            : "menu-dropdown-item-inactive"
                            }`}
                        >
                          {subItem.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <Link
              href={nav.path || "#"}
              className={`menu-item group ${nav.path && isActive(nav.path)
                ? "menu-item-active"
                : "menu-item-inactive"
                }`}
            >
              <span
                className={`${nav.path && isActive(nav.path)
                  ? "menu-item-icon-active"
                  : "menu-item-icon-inactive"
                  }`}
              >
                {nav.icon}
              </span>
              {canShowSubmenu && (
                <span className={`menu-item-text`}>{nav.name}</span>
              )}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${isExpanded || isMobileOpen
          ? "w-[290px]"
          : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex  ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
          }`}
      >
        <Link href="/" className="sidebar-brand-link flex items-center gap-3">
          <span className="sidebar-brand-motion flex items-center gap-4">
            {isExpanded || isHovered || isMobileOpen ? (
              <>
                <Image
                  className="dark:hidden"
                  src="/images/logo/logo.png"
                  alt="Logo"
                  width={76}
                  height={76}
                />
                <Image
                  className="hidden dark:block"
                  src="/images/logo/logo-dark.png"
                  alt="Logo"
                  width={76}
                  height={76}
                />
                <span className="text-gray-800 dark:text-white/90 font-bold text-[15px] leading-snug">
                  Nusakarya <br /> Automotive AQMS
                </span>
              </>
            ) : (
              <Image
                src="/images/logo/logo.png"
                alt="Logo"
                width={52}
                height={52}
              />
            )}
          </span>
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "justify-start"
                  }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(visibleNavItems)}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
