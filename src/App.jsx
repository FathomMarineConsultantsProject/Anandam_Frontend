import PresenceBeat from "./components/PresenceBeat";
import MoodPrompt from "./components/mood/MoodPrompt";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SignedOutOnly, ToSignIn } from "./components/auth/AuthRoutes";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import DashboardPage from "./pages/DashboardPage";
import MoodCheckinPage from "./pages/MoodCheckinPage";
import PerfectDaySchedulePage from "./pages/PerfectDaySchedulePage";
import WorkRestPage from "./pages/WorkRestPage";
import FitnessPage from "./pages/FitnessPage";
import MoodPage from "./pages/MoodPage";
import EmergencyPage from "./pages/EmergencyPage";
import ProfilePage from "./pages/ProfilePage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import BreathingPage from "./pages/BreathingPage";
import BrainGamesPage from "./pages/BrainGamesPage";

import BlogsPage from "./pages/BlogsPage";
import BlogEditorPage from "./pages/BlogEditorPage";
import BlogDetailPage from "./pages/BlogDetailPage";
import PublicBlogPage from "./pages/PublicBlogPage";
import PublicCommunityStoryPage from "./pages/PublicCommunityStoryPage";

import SleepStoriesPage from "./pages/SleepStoriesPage";
import SleepPlayerPage from "./pages/SleepPlayerPage";
import DailyWisdomPage from "./pages/DailyWisdomPage";

import WellbeingQuestionnairesPage from "./pages/WellbeingQuestionnairesPage";
import WellbeingQuestionnairePage from "./pages/WellbeingQuestionnairePage";

import MarketplaceEntryPage from "./pages/MarketplaceEntryPage";
import MarketplaceHubPage from "./pages/MarketplaceHubPage";
import ResortPublicDetailPage from "./pages/ResortPublicDetailPage";
import MarketplaceRetreatPage from "./pages/MarketplaceRetreatPage";
import FamilyPage from "./pages/FamilyPage";
import FamilyJoinPage from "./pages/FamilyJoinPage";
import PractitionerMarketplacePage from "./pages/PractitionerMarketplacePage";
import PractitionerSessionsPage from "./pages/PractitionerSessionsPage";
import PractitionerEnquiryDetailsPage from "./pages/PractitionerEnquiryDetailsPage";
import PractitionerProfilePage from "./pages/PractitionerProfilePage";
import SendEnquiryPage from "./pages/SendEnquiryPage";
import MyEnquiriesPage from "./pages/MyEnquiriesPage";
import EnquiryDetailsPage from "./pages/EnquiryDetailsPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import VideoCallLobbyPage from "./pages/VideoCallLobbyPage";
import VideoCallRoomPage from "./pages/VideoCallRoomPage";
import PractitionerOnboardingPage from "./pages/PractitionerOnboardingPage";
import CreatorAwarePractitionerPage from "./components/creators/CreatorAwarePractitionerPage";
import ResortOnboardingEntry from "./pages/ResortOnboardingEntry";
import MyPropertiesPage from "./pages/MyPropertiesPage";

import PractitionerOwnProfilePage from "./pages/PractitionerOwnProfilePage";
import AdminPractitionersPage from "./pages/AdminPractitionersPage";

import AppLayout from "./components/layout/AppLayout";
import InquiriesPage from "./pages/InquiriesPage";
import InquiryDetailPage from "./pages/InquiryDetailPage";
import AdminPlatformPage from "./pages/AdminPlatformPage";
import CompanyAdminPage from "./pages/CompanyAdminPage";
import BookSessionPage from "./pages/BookSessionPage";
import AvailabilityPage from "./pages/AvailabilityPage";
import EarningsPage from "./pages/EarningsPage";

import JournalPage
  from "./pages/JournalPage";

import JournalTemplatePage
  from "./pages/JournalTemplatePage";

import JournalCustomPage
  from "./pages/JournalCustomPage";

import JournalEntriesPage
  from "./pages/JournalEntriesPage";

import PsychometricOverviewPage
  from "./pages/PsychometricOverviewPage";

import PsychometricDisclaimerPage
  from "./pages/PsychometricDisclaimerPage";

import PsychometricTestIntroPage
  from "./pages/PsychometricTestIntroPage";

import PsychometricAssessmentPage
  from "./pages/PsychometricAssessmentPage";

import PsychometricResultPage
  from "./pages/PsychometricResultPage";

import WellnessReminder
  from "./components/reminders/WellnessReminder";

import WorkRestReminder
  from "./components/reminders/WorkRestReminder";

import WelcomeLoadingPage from "./pages/WelcomeLoadingPage";


/* =====================================================
   SITE ACCESS
   ===================================================== */

import {
  SiteAccessProvider,
} from "./context/SiteAccessContext";

import SiteAccessGate
  from "./components/access/SiteAccessGate";

import SiteAccessModal
  from "./components/access/SiteAccessModal";

import {
  WellbeingAccessProvider,
} from "./context/WellbeingAccessContext";

import WellbeingAccessGate
  from "./components/access/WellbeingAccessGate";

import WellbeingAccessModal
  from "./components/access/WellbeingAccessModal";


import {
  getStoredToken,
  getStoredUser,
} from "./utils/storage";

import {
  getStoredAuthUser,
  getStoredPractitionerOnboarding,
} from "./api/authApi";


function practitionerNeedsOnboarding() {
  const user =
    getStoredAuthUser();

  const onboarding =
    getStoredPractitionerOnboarding();


  return (
    user?.role ===
      "PRACTITIONER" &&
    onboarding?.completed !==
      true
  );
}


/* =====================================================
   AUTH
   ===================================================== */

function RequireAuth({
  children,
}) {
  if (!getStoredToken()) {
    return <ToSignIn />;
  }

  return children;
}


/* =====================================================
   AUTH + SITE SUBSCRIPTION
   ===================================================== */

function RequireSiteAccess({
  children,
}) {
  return (
    <RequireAuth>
      <SiteAccessGate>
        {children}
      </SiteAccessGate>
    </RequireAuth>
  );
}


/* =====================================================
   MARKETPLACE INVITE AND FLEET CARE ACCESS
   All signed-in roles can open Invite and Fleet Care after quick mood.
   All other Marketplace tabs keep their site-access gate.
   ===================================================== */
function RequireMarketplaceOrInviteAccess({ children }) {
  const location = useLocation();
  const isFreeMarketplaceTab = ["invite", "fleet-care"].includes(
    new URLSearchParams(location.search).get("tab")
  );

  return isFreeMarketplaceTab ? (
    <RequireAuth>{children}</RequireAuth>
  ) : (
    <RequireSiteAccess>{children}</RequireSiteAccess>
  );
}


/* =====================================================
   AUTH + WELLBEING ENTRY ACCESS

   Active 30-day Anandam pass:
   opens directly.

   No active pass:
   1 token is required for each new visit to Wellbeing.
   Internal /app/wellbeing/... navigation stays inside
   the same paid entry.
   ===================================================== */

function RequireWellbeingAccess({
  children,
}) {
  return (
    <RequireAuth>
      <WellbeingAccessGate>
        {children}
      </WellbeingAccessGate>
    </RequireAuth>
  );
}


/* =====================================================
   PRACTITIONER
   ===================================================== */

function RequirePractitioner({
  children,
}) {
  const location =
    useLocation();

  const user =
    getStoredAuthUser();


  if (!getStoredToken()) {
    return <ToSignIn />;
  }


  if (
    !["PRACTITIONER", "SUPER_ADMIN"].includes(user?.role)
  ) {
    return (
      <Navigate
        to="/marketplace"
        replace
      />
    );
  }


  if (
    practitionerNeedsOnboarding() &&
    location.pathname !==
      "/practitioner/onboarding"
  ) {
    return (
      <Navigate
        to="/practitioner/onboarding"
        replace
      />
    );
  }


  return children;
}


/* =====================================================
   PRACTITIONER + SITE ACCESS
   ===================================================== */

function RequirePractitionerSiteAccess({
  children,
}) {
  return (
    <RequirePractitioner>
      <SiteAccessGate>
        {children}
      </SiteAccessGate>
    </RequirePractitioner>
  );
}


/* =====================================================
   NORMAL USER
   ===================================================== */

function RequireNormalUser({
  children,
}) {
  const user =
    getStoredAuthUser();


  if (!getStoredToken()) {
    return <ToSignIn />;
  }


  if (
    user?.role ===
      "PRACTITIONER"
  ) {
    return (
      <Navigate
        to="/marketplace/practitioner"
        replace
      />
    );
  }


  return children;
}


/* =====================================================
   NORMAL USER + SITE ACCESS
   ===================================================== */

function RequireNormalUserSiteAccess({
  children,
}) {
  return (
    <RequireNormalUser>
      <SiteAccessGate>
        {children}
      </SiteAccessGate>
    </RequireNormalUser>
  );
}


/* =====================================================
   MARKETPLACE ROLE ENTRY
   ===================================================== */

function MarketplaceRoleEntry() {
  const user =
    getStoredAuthUser();


  if (
    user?.role ===
      "PRACTITIONER" &&
      !["experiences", "invite", "stays", "families", "programmes", "children", "fleet-care", "gifts", "creators", "library", "community"].includes(
        new URLSearchParams(window.location.search).get("tab")
      )
  ) {
    return (
      <Navigate
        to="/marketplace/practitioner/sessions?tab=new"
        replace
      />
    );
  }


  return (
    <MarketplaceHubPage />
  );
}


/* =====================================================
   ROLE-AWARE PROFILE
   A practitioner's own profile is not behind site access.
   ===================================================== */

function ProfileEntry() {
  if (getStoredAuthUser()?.role === "PRACTITIONER") {
    return (
      <RequireAuth>
        <CreatorAwarePractitionerPage mode="profile" fallback={<PractitionerOwnProfilePage />} />
      </RequireAuth>
    );
  }

  return (
    <RequireSiteAccess>
      <ProfilePage />
    </RequireSiteAccess>
  );
}


/* UI guard only. The API enforces the SUPER_ADMIN role. */
function RequireCompanyAdmin({ children }) {
  if (!getStoredToken()) {
    return <ToSignIn />;
  }

  const role = getStoredAuthUser()?.role;

  const companyId = new URLSearchParams(
    window.location.search
  ).get("companyId");

  const isCompanyAdmin =
    role === "COMPANY_ADMIN";

  const isSuperAdminPreview =
    role === "SUPER_ADMIN" && Boolean(companyId);

  if (!isCompanyAdmin && !isSuperAdminPreview) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function RequireSuperAdmin({ children }) {
  if (!getStoredToken()) {
    return <ToSignIn />;
  }
  if (getStoredAuthUser()?.role !== "SUPER_ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}


/* =====================================================
   ROUTES
   ===================================================== */

/* Resort management uses the existing owner JWT and is not token-gated. */
function RequireResortOwner({ children }) {
  if (!getStoredToken()) {
    return <ToSignIn />;
  }
  // Match the role source used by BottomNav (authApi first).
  // The generic storage user can be stale from a previous login.
  const user = getStoredAuthUser() || getStoredUser();
  if (!["RESORT_OWNER", "SUPER_ADMIN"].includes(user?.role)) {
    return <Navigate to="/marketplace" replace />;
  }
  return children;
}

function AppRoutes() {
  useAuth();

  return (
    <>
      <WellnessReminder />

      <WorkRestReminder />

      <MoodPrompt />

      <SiteAccessModal />

      <WellbeingAccessModal />

      <Routes>

        {/* =================================================
            PUBLIC
            ================================================= */}

        <Route
          path="/"
          element={
            <SignedOutOnly key="landing">
              <LandingPage />
            </SignedOutOnly>
          }
        />

        <Route
          path="/login"
          element={
            <SignedOutOnly key="login">
              <LoginPage />
            </SignedOutOnly>
          }
        />

        <Route
          path="/signup"
          element={
            <SignedOutOnly key="signup">
              <SignupPage />
            </SignedOutOnly>
          }
        />

        <Route
          path="/forgot-password"
          element={
            <ForgotPasswordPage />
          }
        />

        <Route
          path="/blog/:shareToken"
          element={
            <PublicBlogPage />
          }
        />


        {/* Public Community story links: only EVERYONE stories are returned by the API. */}
        <Route
          path="/blog/community/:shareToken"
          element={<PublicCommunityStoryPage />}
        />

        {/* Existing login welcome screen: keep for every account type. */}
        <Route
          path="/welcome"
          element={
            <RequireAuth>
              <WelcomeLoadingPage />
            </RequireAuth>
          }
        />

        {/* =================================================
            RESORT OWNER ONBOARDING
            Public during signup: no account exists yet.
            Keep outside RequireAuth / SiteAccessGate.
            ================================================= */}

        <Route
          path="/resort/onboarding"
          element={<ResortOnboardingEntry />}
        />


        {/* =================================================
            RESORT OWNER — MY PROPERTY (free owner management)
            ================================================= */}
        <Route
          path="/app/my-property"
          element={
            <RequireResortOwner>
              <AppLayout>
                <MyPropertiesPage />
              </AppLayout>
            </RequireResortOwner>
          }
        />

        {/* =================================================
            PRACTITIONER ONBOARDING
            ================================================= */}

        <Route
          path="/practitioner/onboarding"
          element={
            <RequirePractitioner>
              <CreatorAwarePractitionerPage fallback={<PractitionerOnboardingPage />} />
            </RequirePractitioner>
          }
        />


        {/* =================================================
            QUICK MOOD
            FREE
            ================================================= */}

        <Route
          path="/mood-quick"
          element={
            <RequireAuth>
              <MoodPage />
            </RequireAuth>
          }
        />


        {/* =================================================
            DASHBOARD
            FREE
            ================================================= */}

        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />


        {/* =================================================
            PAID MAIN APP
            ================================================= */}

        <Route
          path="/mood"
          element={
            <RequireSiteAccess>
              <MoodCheckinPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/perfect-day"
          element={
            <RequireSiteAccess>
              <PerfectDaySchedulePage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/work-rest"
          element={
            <RequireSiteAccess>
              <WorkRestPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/fitness"
          element={
            <RequireSiteAccess>
              <FitnessPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/emergency"
          element={
            <RequireSiteAccess>
              <EmergencyPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/profile"
          element={
            <ProfileEntry />
          }
        />

        <Route
          path="/practitioner/profile/preview"
          element={
            <RequirePractitioner>
              <AppLayout>
                <PractitionerProfilePage preview />
              </AppLayout>
            </RequirePractitioner>
          }
        />

        <Route
          path="/app/inquiries"
          element={
            <RequireAuth>
              <AppLayout>
                <InquiriesPage />
              </AppLayout>
            </RequireAuth>
          }
        />

        <Route
          path="/app/inquiries/:inquiryId"
          element={
            <RequireAuth>
              <AppLayout>
                <InquiryDetailPage />
              </AppLayout>
            </RequireAuth>
          }
        />

        <Route
          path="/family"
          element={
            <RequireAuth>
              <AppLayout>
                <FamilyPage />
              </AppLayout>
            </RequireAuth>
          }
        />

        <Route path="/family/join/:token" element={<FamilyJoinPage />} />

        <Route
          path="/app/earnings"
          element={
            <RequireAuth>
              <AppLayout>
                <EarningsPage />
              </AppLayout>
            </RequireAuth>
          }
        />

        <Route
          path="/marketplace/practitioner/availability"
          element={
            <RequirePractitioner>
              <AppLayout>
                <AvailabilityPage />
              </AppLayout>
            </RequirePractitioner>
          }
        />

        <Route
          path="/marketplace/practitioners/:slug/book"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <BookSessionPage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />

        <Route
          path="/admin/company"
          element={
            <RequireCompanyAdmin>
              <AppLayout>
                <CompanyAdminPage />
              </AppLayout>
            </RequireCompanyAdmin>
          }
        />

        <Route
          path="/admin/platform"
          element={
            <RequireSuperAdmin>
              <AppLayout>
                <AdminPlatformPage />
              </AppLayout>
            </RequireSuperAdmin>
          }
        />

        <Route
          path="/admin/practitioners"
          element={
            <RequireSuperAdmin>
              <AppLayout>
                <AdminPractitionersPage />
              </AppLayout>
            </RequireSuperAdmin>
          }
        />

        <Route
          path="/app/breathing"
          element={
            <RequireSiteAccess>
              <BreathingPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/brain-games/*"
          element={
            <RequireSiteAccess>
              <BrainGamesPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/sleep-stories"
          element={
            <RequireSiteAccess>
              <SleepStoriesPage />
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/sleep-stories/:slug"
          element={
            <RequireSiteAccess>
              <SleepPlayerPage />
            </RequireSiteAccess>
          }
        />


        {/* =================================================
            JOURNAL
            PAID
            ================================================= */}

        <Route
          path="/app/journal"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/journal/template/:slug"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalTemplatePage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/journal/template/:slug/:entryId"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalTemplatePage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/journal/write"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalCustomPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/journal/write/:entryId"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalCustomPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/app/journal/entries"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <JournalEntriesPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />


        {/* =================================================
            BLOGS
            FREE
            ================================================= */}

        <Route
          path="/app/blogs"
          element={
            <RequireAuth>
              <BlogsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/app/blogs/write"
          element={
            <RequireAuth>
              <BlogEditorPage />
            </RequireAuth>
          }
        />

        <Route
          path="/app/blogs/:blogId/edit"
          element={
            <RequireAuth>
              <BlogEditorPage />
            </RequireAuth>
          }
        />

        <Route
          path="/app/blogs/:blogId"
          element={
            <RequireAuth>
              <BlogDetailPage />
            </RequireAuth>
          }
        />


        {/* =================================================
            DAILY WISDOM
            PAID
            ================================================= */}

        <Route
          path="/app/daily-wisdom"
          element={
            <RequireSiteAccess>
              <DailyWisdomPage />
            </RequireSiteAccess>
          }
        />


        {/* =================================================
            WELLBEING
            1-TOKEN ENTRY WITHOUT SITE PASS

            Active 30-day Anandam access includes Wellbeing.
            Existing psychometric test charges remain separate.
            ================================================= */}

        <Route
          path="/app/wellbeing"
          element={
            <RequireWellbeingAccess>
              <WellbeingQuestionnairesPage />
            </RequireWellbeingAccess>
          }
        />


        {/* PSYCHOMETRIC ENTRY */}

        <Route
          path="/app/wellbeing/psychometrics/:testCode"
          element={
            <RequireWellbeingAccess>
              <PsychometricTestIntroPage />
            </RequireWellbeingAccess>
          }
        />


        {/* PSYCHOMETRIC OVERVIEW */}

        <Route
          path="/app/wellbeing/psychometrics/:testCode/overview"
          element={
            <RequireWellbeingAccess>
              <PsychometricOverviewPage />
            </RequireWellbeingAccess>
          }
        />


        {/* DISCLAIMER */}

        <Route
          path="/app/wellbeing/psychometrics/:testCode/attempts/:attemptId/disclaimer"
          element={
            <RequireWellbeingAccess>
              <PsychometricDisclaimerPage />
            </RequireWellbeingAccess>
          }
        />


        {/* ASSESSMENT */}

        <Route
          path="/app/wellbeing/psychometrics/:testCode/attempts/:attemptId"
          element={
            <RequireWellbeingAccess>
              <PsychometricAssessmentPage />
            </RequireWellbeingAccess>
          }
        />


        {/* RESULTS */}

        <Route
          path="/app/wellbeing/psychometrics/:testCode/results/:attemptId"
          element={
            <RequireWellbeingAccess>
              <PsychometricResultPage />
            </RequireWellbeingAccess>
          }
        />


        {/* WELLBEING QUESTIONNAIRE */}

        <Route
          path="/app/wellbeing/:slug"
          element={
            <RequireWellbeingAccess>
              <WellbeingQuestionnairePage />
            </RequireWellbeingAccess>
          }
        />


        {/* =================================================
            MARKETPLACE
            PAID
            ================================================= */}

        <Route
          path="/marketplace"
          element={
            <RequireMarketplaceOrInviteAccess>
              <AppLayout>
                <MarketplaceRoleEntry />
              </AppLayout>
            </RequireMarketplaceOrInviteAccess>
          }
        />


        {/* Public listing details remain inside paid marketplace access. */}
        <Route
          path="/marketplace/resorts/:slug"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <ResortPublicDetailPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        <Route
          path="/marketplace/retreats/:eventId"
          element={
            <RequireSiteAccess>
              <AppLayout>
                <MarketplaceRetreatPage />
              </AppLayout>
            </RequireSiteAccess>
          }
        />

        {/* NORMAL USER MARKETPLACE */}

        <Route
          path="/marketplace/practitioners/:slug"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <PractitionerProfilePage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />

        <Route
          path="/marketplace/practitioners/:slug/enquire"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <SendEnquiryPage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />

        <Route
          path="/marketplace/enquiries"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <MyEnquiriesPage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />

        <Route
          path="/marketplace/enquiries/:enquiryId"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <EnquiryDetailsPage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />

        <Route
          path="/marketplace/appointments"
          element={
            <RequireNormalUserSiteAccess>
              <AppLayout>
                <MyAppointmentsPage />
              </AppLayout>
            </RequireNormalUserSiteAccess>
          }
        />


        {/* =================================================
            VIDEO
            PAID
            ================================================= */}

        <Route
          path="/marketplace/appointments/:appointmentId/join"
          element={
            <RequireAuth>
              <AppLayout>
                <VideoCallLobbyPage />
              </AppLayout>
            </RequireAuth>
          }
        />

        <Route
          path="/marketplace/appointments/:appointmentId/call"
          element={
            <RequireAuth>
              <AppLayout>
                <VideoCallRoomPage />
              </AppLayout>
            </RequireAuth>
          }
        />


        {/* =================================================
            PRACTITIONER
            ================================================= */}

        <Route
          path="/marketplace/practitioner"
          element={
            <RequirePractitionerSiteAccess>
              <Navigate
                to="/marketplace/practitioner/sessions?tab=new"
                replace
              />
            </RequirePractitionerSiteAccess>
          }
        />

        <Route
          path="/marketplace/practitioner/sessions"
          element={
            <RequirePractitionerSiteAccess>
              <AppLayout>
                <PractitionerSessionsPage />
              </AppLayout>
            </RequirePractitionerSiteAccess>
          }
        />

        <Route
          path="/marketplace/practitioner/enquiries/:enquiryId"
          element={
            <RequirePractitionerSiteAccess>
              <AppLayout>
                <PractitionerEnquiryDetailsPage />
              </AppLayout>
            </RequirePractitionerSiteAccess>
          }
        />


        {/* FALLBACK */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </>
  );
}


/* =====================================================
   ROOT
   ===================================================== */

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PresenceBeat />
        <SiteAccessProvider>
          <WellbeingAccessProvider>
            <AppRoutes />
          </WellbeingAccessProvider>
        </SiteAccessProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}


export default App;