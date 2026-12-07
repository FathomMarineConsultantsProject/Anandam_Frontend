import AppHeader from "./AppHeader";
import BottomNav from "./BottomNav";
import PhotoPrompt from "../practitioner/PhotoPrompt";

function AppLayout({ children }) {
  return (
    <div className="anandam-app-layout">
      <AppHeader />
      <BottomNav />

      <main className="anandam-app-layout__content">
        <PhotoPrompt />
        {children}
      </main>
    </div>
  );
}

export default AppLayout;