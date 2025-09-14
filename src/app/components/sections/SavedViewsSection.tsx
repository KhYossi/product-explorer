import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SavedViews from "../SavedViews";
import ErrorBoundary from "../ErrorBoundary";
import type { SavedView } from "../../utils/api";

interface Props {
  savedViews: SavedView[];
  onApplyView: (view: SavedView) => void;
  onDeleteView: (name: string) => void;
}

const SavedViewsSection: React.FC<Props> = ({
  savedViews,
  onApplyView,
  onDeleteView
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Saved Views</CardTitle>
      </CardHeader>
      <CardContent>
        <ErrorBoundary level="component">
          <SavedViews
            views={savedViews}
            onApply={onApplyView}
            onDelete={onDeleteView}
          />
        </ErrorBoundary>
      </CardContent>
    </Card>
  );
};

export default SavedViewsSection;