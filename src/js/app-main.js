import "./shared/i18n.js";
import {
  initializeStudentAuth,
  signOutStudent,
  studentApiRequest,
} from "./auth.js";
import { storeStudentProfile } from "./utils/student-profile.js";

const navigationContainer = document.querySelector("[data-student-navigation]");

function initializeStudentNavigation() {
  if (!navigationContainer) return;

  const savedStudent = (() => {
    try {
      return JSON.parse(localStorage.getItem("clareon-current-student") || "null");
    } catch {
      return null;
    }
  })();

  const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
  for (const link of navigationContainer.querySelectorAll("a[href]")) {
    const linkPath = new URL(link.href, window.location.origin).pathname.replace(/\/+$/, "") || "/";
    const isCurrentPage = linkPath === currentPath;
    const isCurrentSection = linkPath !== "/" && currentPath.startsWith(`${linkPath}/`);
    if (isCurrentPage || isCurrentSection) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", isCurrentPage ? "page" : "location");
    }
  }

  const sidebar = navigationContainer.querySelector(".student-sidebar");
  const sidebarToggle = navigationContainer.querySelector(".student-sidebar-collapse");
  const layout = navigationContainer.closest(".student-layout");
  const mobileNavigation = window.matchMedia("(max-width: 900px)");
  const sidebarPreferenceKey = "clareon-sidebar-collapsed";
  try {
    if (localStorage.getItem(sidebarPreferenceKey) === "true") {
      layout?.classList.add("student-sidebar-collapsed");
    }
  } catch (error) {
    console.warn("Unable to restore the sidebar preference.", error);
  }

  const topbar = document.querySelector(".student-topbar");
  if (topbar) {
    const topbarBrand = document.createElement("a");
    const topbarLogo = document.createElement("img");

    topbarBrand.className = "student-topbar-brand";
    topbarBrand.href = "/pages/dashboard/";
    topbarBrand.setAttribute("aria-label", "Kyambogo University student portal home");
    topbarLogo.src = "/images/logo/kyu-logo.png";
    topbarLogo.alt = "";
    topbarLogo.width = 180;
    topbarLogo.height = 142;
    topbarBrand.append(topbarLogo);
    const pageTitle = topbar.querySelector("h1");
    if (pageTitle) topbar.insertBefore(topbarBrand, pageTitle);
    else topbar.append(topbarBrand);

    const studentName =
      typeof savedStudent?.name === "string" && savedStudent.name.trim()
        ? savedStudent.name.trim()
        : "Student";
    const registrationNumber =
      typeof savedStudent?.registrationNumber === "string"
        ? savedStudent.registrationNumber.trim()
        : "";
    const initials = studentName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
    const actions = document.createElement("nav");
    const accountMenu = document.createElement("div");
    const accountToggle = document.createElement("button");
    const avatar = document.createElement("span");
    const identity = document.createElement("span");
    const name = document.createElement("strong");
    const registration = document.createElement("small");
    const dropdown = document.createElement("div");
    const dropdownIdentity = document.createElement("div");
    const dropdownName = document.createElement("strong");
    const dropdownRegistration = document.createElement("small");
    const profileLink = document.createElement("a");
    const settingsLink = document.createElement("a");
    const signOutButton = document.createElement("button");

    actions.className = "student-topbar-actions";
    actions.setAttribute("aria-label", "Account actions");
    accountMenu.className = "student-account-menu";
    accountToggle.className = "student-topbar-profile";
    accountToggle.type = "button";
    accountToggle.setAttribute("aria-label", `Open account menu for ${studentName}`);
    accountToggle.setAttribute("aria-expanded", "false");
    accountToggle.setAttribute("aria-controls", "student-account-dropdown");
    avatar.className = "student-topbar-profile__avatar";
    avatar.textContent = initials;
    identity.className = "student-topbar-profile__identity";
    name.textContent = studentName;
    registration.textContent = registrationNumber;
    identity.append(name, registration);
    accountToggle.append(avatar, identity);

    dropdown.className = "student-account-dropdown";
    dropdown.id = "student-account-dropdown";
    dropdown.hidden = true;
    dropdownIdentity.className = "student-account-dropdown__identity";
    dropdownName.textContent = studentName;
    dropdownRegistration.textContent = registrationNumber;
    dropdownIdentity.append(dropdownName, dropdownRegistration);

    profileLink.className = "student-account-dropdown__link";
    profileLink.href = "/pages/profile/";
    profileLink.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i><span>Profile</span>';
    settingsLink.className = "student-account-dropdown__link";
    settingsLink.href = "/pages/settings/";
    settingsLink.innerHTML = '<i class="fas fa-gear" aria-hidden="true"></i><span>Settings</span>';
    signOutButton.className = "student-account-dropdown__signout";
    signOutButton.type = "button";
    signOutButton.innerHTML =
      '<i class="fas fa-arrow-right-from-bracket" aria-hidden="true"></i><span>Sign out</span>';
    dropdown.append(dropdownIdentity, profileLink, settingsLink, signOutButton);
    accountMenu.append(accountToggle, dropdown);

    const notificationLink = topbar.querySelector(".student-notification-link");
    if (notificationLink) actions.append(notificationLink);
    actions.append(accountMenu);
    topbar.append(actions);

    const closeAccountMenu = (restoreFocus = false) => {
      dropdown.hidden = true;
      accountToggle.setAttribute("aria-expanded", "false");
      accountToggle.setAttribute("aria-label", `Open account menu for ${studentName}`);
      document.body.classList.remove("student-account-open");
      if (restoreFocus) accountToggle.focus();
    };

    accountToggle.addEventListener("click", () => {
      const open = dropdown.hidden;
      dropdown.hidden = !open;
      accountToggle.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("student-account-open", open);
      accountToggle.setAttribute(
        "aria-label",
        `${open ? "Close" : "Open"} account menu for ${studentName}`,
      );
    });

    document.addEventListener("pointerdown", (event) => {
      if (!accountMenu.contains(event.target)) closeAccountMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !dropdown.hidden) closeAccountMenu(true);
    });
    signOutButton.addEventListener("click", async () => {
      signOutButton.disabled = true;
      try {
        await signOutStudent(`${window.location.origin}/`);
      } catch (error) {
        console.error("Unable to sign out of the Student Portal.", error);
        window.alert("Sign-out could not be completed. Please try again.");
        signOutButton.disabled = false;
      }
    });
  }

  let backdrop = document.querySelector(".student-nav-backdrop");

  if (!backdrop) {
    backdrop = document.createElement("button");
    backdrop.type = "button";
    backdrop.className = "student-nav-backdrop";
    backdrop.setAttribute("aria-label", "Close navigation");
    document.body.appendChild(backdrop);
  }

  let menuButton = document.querySelector(".student-menu-toggle");
  sidebar?.setAttribute("id", "student-navigation");
  if (!menuButton && topbar) {
    menuButton = document.createElement("button");
    menuButton.type = "button";
    menuButton.className = "student-menu-toggle";
    menuButton.setAttribute("aria-label", "Open navigation");
    menuButton.setAttribute("aria-controls", "student-navigation");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.innerHTML = '<i class="fas fa-bars" aria-hidden="true"></i>';
    topbar.prepend(menuButton);
  }

  const updateNavigationToggle = () => {
    if (!menuButton) return;

    const expanded = mobileNavigation.matches
      ? document.body.classList.contains("student-nav-open")
      : !layout?.classList.contains("student-sidebar-collapsed");
    menuButton.setAttribute("aria-expanded", String(expanded));
    menuButton.setAttribute(
      "aria-label",
      mobileNavigation.matches
        ? expanded
          ? "Close navigation"
          : "Open navigation"
        : expanded
          ? "Collapse navigation"
          : "Expand navigation",
    );
    sidebarToggle?.setAttribute("aria-expanded", String(expanded));
    sidebarToggle?.setAttribute(
      "aria-label",
      expanded ? "Collapse navigation" : "Expand navigation",
    );
  };

  const toggleDesktopSidebar = () => {
    if (!layout) return;

    const collapsed = layout.classList.toggle("student-sidebar-collapsed");
    try {
      localStorage.setItem(sidebarPreferenceKey, String(collapsed));
    } catch (error) {
      console.warn("Unable to save the sidebar preference.", error);
    }
    updateNavigationToggle();
    if (collapsed) {
      menuButton?.focus();
    } else {
      sidebarToggle?.focus();
    }
  };

  const setMenuOpen = (open) => {
    document.body.classList.toggle("student-nav-open", open);
    updateNavigationToggle();
  };

  menuButton?.addEventListener("click", () => {
    if (mobileNavigation.matches) {
      setMenuOpen(!document.body.classList.contains("student-nav-open"));
      return;
    }

    toggleDesktopSidebar();
  });
  sidebarToggle?.addEventListener("click", () => {
    if (!mobileNavigation.matches) toggleDesktopSidebar();
  });
  backdrop.addEventListener("click", () => setMenuOpen(false));
  navigationContainer.querySelectorAll(".student-sidebar__nav a").forEach((link) => {
    link.addEventListener("click", () => {
      if (mobileNavigation.matches) setMenuOpen(false);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileNavigation.matches) setMenuOpen(false);
  });
  mobileNavigation.addEventListener("change", () => {
    setMenuOpen(false);
    updateNavigationToggle();
  });
  updateNavigationToggle();
}

async function initializeStudentPortal() {
  const isProtectedPage = document.body.classList.contains("student-portal-page");

  if (isProtectedPage) {
    try {
      const { authenticated } = await initializeStudentAuth();
      if (!authenticated) {
        window.location.replace("/");
        return;
      }

      const student = await studentApiRequest("/api/v1/student/onboarding");
      if (student.registered === false) {
        window.location.replace("/pages/signup/");
        return;
      }
      if (student.registered !== true) {
        throw new Error("The Student API returned an unexpected account status.");
      }

      const profile = student.profile;
      const registrationNumber = student.enrolment?.registrationNumber;
      if (
        !profile ||
        typeof profile.name !== "string" ||
        typeof profile.email !== "string" ||
        typeof profile.studentNumber !== "string" ||
        typeof registrationNumber !== "string"
      ) {
        throw new Error("The Student API returned an incomplete student profile.");
      }
      if (
        !profile.name.trim() ||
        !profile.email.trim() ||
        !profile.studentNumber.trim() ||
        !registrationNumber.trim()
      ) {
        throw new Error("The Student API returned an incomplete student profile.");
      }

      storeStudentProfile({
        name: profile.name,
        email: profile.email,
        studentNumber: profile.studentNumber,
        registrationNumber,
      });
      document.body.classList.add("student-auth-ready");
    } catch (error) {
      console.error("Unable to verify access to the Student Portal page.", error);
      window.location.replace("/?authError=1");
      return;
    }
  }

  initializeStudentNavigation();
}

initializeStudentPortal();

if (import.meta.env.PROD && "serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js").catch((error) => {
      console.error("Unable to register the student portal service worker.", error);
    });
  });
}
