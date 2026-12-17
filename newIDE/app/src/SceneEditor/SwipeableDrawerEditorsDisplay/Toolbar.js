// @flow
import { t, Trans } from '@lingui/macro';
import { type I18n as I18nType } from '@lingui/core';
import * as React from 'react';
import { ToolbarGroup } from '../../UI/Toolbar';
import IconButton from '../../UI/IconButton';
import ElementWithMenu from '../../UI/Menu/ElementWithMenu';
import ToolbarCommands from '../ToolbarCommands';
import { type MenuItemTemplate } from '../../UI/Menu/Menu.flow';
import ZoomInIcon from '../../UI/CustomSvgIcons/ZoomIn';
import CompactToggleButtons from '../../UI/CompactToggleButtons';
import Grid2d from '../../UI/CustomSvgIcons/Grid2d';
import Grid3d from '../../UI/CustomSvgIcons/Grid3d';
import ThreeDotsMenu from '../../UI/CustomSvgIcons/ThreeDotsMenu';

type Props = {|
  editorMode: '2d-editor' | '3d-editor',
  setEditorMode: ('2d-editor' | '3d-editor') => void,
  toggleObjectsList: () => void,
  toggleObjectGroupsList: () => void,
  toggleProperties: () => void,
  toggleInstancesList: () => void,
  toggleLayersList: () => void,
  undo: () => void,
  canUndo: boolean,
  redo: () => void,
  canRedo: boolean,
  deleteSelection: () => void,
  selectedInstancesCount: number,
  isWindowMaskShown: boolean,
  toggleWindowMask: () => void,
  isGridShown: boolean,
  toggleGrid: () => void,
  openSetupGrid: () => void,
  getContextMenuZoomItems: I18nType => Array<MenuItemTemplate>,
  setZoomFactor: number => void,
  zoomToFitScene: () => void,
  onOpenSettings: () => void,
  onOpenSceneVariables: () => void,
|};

const Toolbar: React.ComponentType<Props> = React.memo<Props>(function(props) {
  return (
    <>
      <ToolbarCommands
        toggleObjectsList={props.toggleObjectsList}
        toggleObjectGroupsList={props.toggleObjectGroupsList}
        togglePropertiesPanel={props.toggleProperties}
        toggleInstancesList={props.toggleInstancesList}
        toggleLayersList={props.toggleLayersList}
        undo={props.undo}
        canUndo={props.canUndo}
        redo={props.redo}
        canRedo={props.canRedo}
        deleteSelection={props.deleteSelection}
        toggleWindowMask={props.toggleWindowMask}
        toggleGrid={props.toggleGrid}
        setupGrid={props.openSetupGrid}
        canDeleteSelection={props.selectedInstancesCount !== 0}
        onOpenSceneVariables={props.onOpenSceneVariables}
      />
      <CompactToggleButtons
        id="game-editor-toggle"
        noSeparator
        buttons={[
          {
            id: '2d-instances-editor',
            renderIcon: className => <Grid2d className={className} />,
            tooltip: <Trans>Top-down, classic editor</Trans>,
            label: '2D',
            onClick: () => {
              props.setEditorMode('2d-editor');
            },
            isActive: props.editorMode === '2d-editor',
          },
          {
            id: '3d-game-editor',
            renderIcon: className => <Grid3d className={className} />,
            tooltip: <Trans>3D, real-time editor (new)</Trans>,
            label: '3D',
            onClick: () => {
              props.setEditorMode('3d-editor');
            },
            isActive: props.editorMode === '3d-editor',
          },
        ]}
      />
      <ElementWithMenu
        element={
          <IconButton
            size="small"
            color="default"
            tooltip={t`Change editor zoom`}
          >
            <ZoomInIcon />
          </IconButton>
        }
        buildMenuTemplate={(i18n: I18nType) => [
          ...props.getContextMenuZoomItems(i18n),
          { type: 'separator' },
          { label: '5%', click: () => props.setZoomFactor(0.05) },
          { label: '10%', click: () => props.setZoomFactor(0.1) },
          { label: '25%', click: () => props.setZoomFactor(0.25) },
          { label: '50%', click: () => props.setZoomFactor(0.5) },
          { label: '100%', click: () => props.setZoomFactor(1.0) },
          { label: '150%', click: () => props.setZoomFactor(1.5) },
          { label: '200%', click: () => props.setZoomFactor(2.0) },
          { label: '400%', click: () => props.setZoomFactor(4.0) },
        ]}
      />
      <ToolbarGroup lastChild>
        <ElementWithMenu
          element={
            <IconButton size="small" color="default" tooltip={t`More`}>
              <ThreeDotsMenu />
            </IconButton>
          }
          buildMenuTemplate={(i18n: I18nType) => [
            {
              label: i18n._(t`Undo the last changes`),
              enabled: props.canUndo,
              click: props.undo,
            },
            {
              label: i18n._(t`Redo the last changes`),
              enabled: props.canRedo,
              click: props.redo,
            },
            {
              label: i18n._(t`Delete the selected instances from the scene`),
              enabled: props.selectedInstancesCount > 0,
              click: () => props.deleteSelection(),
            },
            {
              label: i18n._(t`Fit scene to canvas`),
              click: props.zoomToFitScene,
            },
            { type: 'separator' },
            {
              type: 'checkbox',
              label: i18n._(t`Show Mask`),
              checked: props.isWindowMaskShown,
              click: () => props.toggleWindowMask(),
            },
            {
              type: 'checkbox',
              label: i18n._(t`Show grid`),
              checked: props.isGridShown,
              click: () => props.toggleGrid(),
            },
            { type: 'separator' },
            {
              label: i18n._(t`Setup grid`),
              click: () => props.openSetupGrid(),
            },
            { type: 'separator' },
            {
              label: i18n._(t`Open settings`),
              click: () => props.onOpenSettings(),
            },
            {
              label: i18n._(t`Open scene variables`),
              click: () => props.onOpenSceneVariables(),
            },
          ]}
        />
      </ToolbarGroup>
    </>
  );
});

export default Toolbar;
