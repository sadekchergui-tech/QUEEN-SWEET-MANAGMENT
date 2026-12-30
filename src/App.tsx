import { useState } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import { DataProvider } from '@/context/DataContext';
import { Shell } from '@/components/Shell';
import { AccessGate, isUnlocked } from '@/components/AccessGate';
import type { PageKey } from '@/components/Shell';
import { Dashboard } from '@/pages/Dashboard';
import { Products } from '@/pages/Products';
import { Recipes } from '@/pages/Recipes';
import { Materials } from '@/pages/Materials';
import { Purchases } from '@/pages/Purchases';
import { ProductionPage } from '@/pages/Production';
import { Stock } from '@/pages/Stock';
import { Sales } from '@/pages/Sales';
import { Customers } from '@/pages/Customers';
import { Employees } from '@/pages/Employees';
import { Treasury } from '@/pages/Treasury';
import { Reports } from '@/pages/Reports';
import { Settings } from '@/pages/Settings';

function Router() {
  const [page, setPage] = useState<PageKey>('dashboard');
  const { t } = useApp();

  const render = () => {
    switch (page) {
      case 'dashboard': return <Dashboard setPage={setPage} />;
      case 'products': return <Products />;
      case 'recipes': return <Recipes />;
      case 'materials': return <Materials />;
      case 'purchases': return <Purchases />;
      case 'production': return <ProductionPage />;
      case 'stock': return <Stock />;
      case 'sales': return <Sales />;
      case 'customers': return <Customers />;
      case 'employees': return <Employees />;
      case 'treasury': return <Treasury />;
      case 'reports': return <Reports />;
      case 'settings': return <Settings />;
      default: return <Dashboard setPage={setPage} />;
    }
  };

  return (
    <Shell key={t('appName')} page={page} setPage={setPage}>{render()}</Shell>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState(isUnlocked());
  return (
    <AppProvider>
      {unlocked ? (
        <DataProvider>
          <Router />
        </DataProvider>
      ) : (
        <AccessGate onUnlock={() => setUnlocked(true)} />
      )}
    </AppProvider>
  );
}
