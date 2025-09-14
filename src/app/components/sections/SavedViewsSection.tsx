import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SavedView } from '../../utils/api';
import ErrorBoundary from '../ErrorBoundary';
import SavedViews from '../SavedViews';

interface Props {
  savedViews: SavedView[];
  onApplyView: (view: SavedView) => void;
  onDeleteView: (name: string) => void;
}

const SavedViewsSection: React.FC<Props> = ({ savedViews, onApplyView, onDeleteView }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Saved Views</CardTitle>
      </CardHeader>
      <CardContent>
        <ErrorBoundary level="component">
          <SavedViews views={savedViews} onApply={onApplyView} onDelete={onDeleteView} />
        </ErrorBoundary>
      </CardContent>
    </Card>
  );
};

export default SavedViewsSection;
