import React from 'react';

interface Props {
  children: React.ReactNode;
}

export const MainLayout: React.FC<Props> = ({ children }) => {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trustana Product Explorer</h1>
          <p className="text-muted-foreground">Filter and explore product data with advanced query capabilities</p>
        </div>
      </div>
      {children}
    </div>
  );
};