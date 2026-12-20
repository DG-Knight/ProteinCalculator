import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PwaInstallModal } from './components/PwaInstallModal';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { Toast } from './components/Toast';
import { TopNav } from './components/TopNav';
import { shiftDateKey } from './domain/dateUtils';
import { CalculatorTab } from './features/calculator/CalculatorTab';
import { MealsTab } from './features/meals/MealsTab';
import { ProfileTab } from './features/profile/ProfileTab';
import { TrackerTab } from './features/tracker/TrackerTab';
import { useAppStore } from './hooks/useAppStore';
import { usePwaInstall } from './hooks/usePwaInstall';
import { usePwaUpdate } from './hooks/usePwaUpdate';

/** คอมโพเนนต์หลักของแอป ProteinCalculator PWA v2.0.0 ("โปรตีนพอดี") */
function AppShell() {
  const store = useAppStore();
  const pwaInstall = usePwaInstall();
  const pwaUpdate = usePwaUpdate();

  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark =
    store.state.profile.theme === 'dark' ||
    (store.state.profile.theme === 'system' && prefersDark);

  const yesterdayKey = shiftDateKey(store.selectedDate, -1);
  const yesterdayLogCount = store.state.logsByDate[yesterdayKey]?.entries.length ?? 0;

  return (
    <div className="min-h-dvh flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <TopNav
        activeTab={store.activeTab}
        onSelectTab={store.setActiveTab}
        isDark={isDark}
        onToggleTheme={store.cycleTheme}
        isInstalled={pwaInstall.isInstalled}
        onOpenInstall={pwaInstall.openInstallModal}
        isOnline={store.isOnline}
        hasUpdate={pwaUpdate.needRefresh}
      />

      <PwaUpdateBanner
        visible={pwaUpdate.needRefresh}
        onUpdate={pwaUpdate.applyUpdate}
        onDismiss={pwaUpdate.dismissUpdate}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 pt-5 safe-x main-safe-bottom sm:pt-6">
        {store.activeTab === 'calculator' && (
          <CalculatorTab
            profile={store.state.profile}
            result={store.proteinResult}
            macros={store.macros}
            water={store.waterIntake}
            onUpdateProfile={store.updateProfile}
            onResetProfile={store.resetProfile}
            onGoToTracker={() => store.setActiveTab('tracker')}
            onNotify={(message, tone) => store.showToast({ message, tone })}
          />
        )}

        {store.activeTab === 'tracker' && (
          <TrackerTab
            selectedDate={store.selectedDate}
            onSelectDate={store.setSelectedDate}
            onShiftDate={store.shiftSelectedDate}
            currentLog={store.currentLog}
            yesterdayLogCount={yesterdayLogCount}
            dailyTotals={store.dailyTotals}
            activeTargetG={store.activeTargetG}
            mealCount={store.state.profile.meals}
            goal={store.state.profile.goal}
            waterGoal={store.waterIntake}
            currentWaterMl={store.currentWaterMl}
            onAdjustWater={store.adjustWater}
            allFoods={store.allFoods}
            favoriteFoodIds={store.state.favoriteFoodIds}
            onToggleFavorite={store.toggleFavoriteFood}
            onAddFood={(food, servings) => store.addFoodEntry(food, servings)}
            onUpdateServings={store.updateEntryServings}
            onRemoveEntry={store.removeFoodEntry}
            onCopyYesterday={store.copyFromYesterday}
            onAddCustomFood={store.addCustomFood}
            history7Days={store.history7Days}
            streak={store.streak}
          />
        )}

        {store.activeTab === 'meals' && (
          <MealsTab
            proteinResult={store.proteinResult}
            allFoods={store.allFoods}
            mealTemplates={store.mealTemplates}
            onAddMealTemplate={store.addMealTemplate}
            onAddSingleFood={(food, servings) => store.addFoodEntry(food, servings)}
          />
        )}

        {store.activeTab === 'profile' && (
          <ProfileTab
            profile={store.state.profile}
            result={store.proteinResult}
            macros={store.macros}
            water={store.waterIntake}
            lastBackupAt={store.state.pwaState.lastBackupAt}
            loggedDaysCount={Object.keys(store.state.logsByDate).length}
            customFoodsCount={store.state.customFoods.length}
            isInstalled={pwaInstall.isInstalled}
            isIos={pwaInstall.isIos}
            canPromptInstall={pwaInstall.canPrompt}
            onOpenInstallModal={pwaInstall.openInstallModal}
            onPromptInstall={pwaInstall.promptInstall}
            onChangeTheme={store.setTheme}
            onExportBackup={store.exportBackup}
            onImportBackup={store.importBackupFromText}
            onResetAllData={store.resetAllData}
            onNotify={(message, tone) => store.showToast({ message, tone })}
          />
        )}
      </main>

      <BottomNav
        activeTab={store.activeTab}
        onSelectTab={store.setActiveTab}
        hasLoggedToday={store.dailyTotals.entryCount > 0}
        hasUpdate={pwaUpdate.needRefresh}
      />

      <PwaInstallModal
        isOpen={pwaInstall.installModalOpen}
        onClose={pwaInstall.closeInstallModal}
        canPrompt={pwaInstall.canPrompt}
        isIos={pwaInstall.isIos}
        isInstalled={pwaInstall.isInstalled}
        onPromptInstall={pwaInstall.promptInstall}
      />

      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
