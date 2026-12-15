// @flow
import { t, Trans } from '@lingui/macro';
import React from 'react';
import FlatButton from '../../UI/FlatButton';
import RaisedButton from '../../UI/RaisedButton';
import {
  type ExtensionShortHeader,
  type ExtensionHeader,
  type BehaviorShortHeader,
  type ObjectShortHeader,
  getExtensionHeader,
} from '../../Utils/GDevelopServices/Extension';
import {
  getBreakingChanges,
  formatOldBreakingChanges,
  formatBreakingChanges,
  isCompatibleWithGDevelopVersion,
} from '../../Utils/Extension/ExtensionCompatibilityChecker.js';
import LeftLoader from '../../UI/LeftLoader';
import PlaceholderLoader from '../../UI/PlaceholderLoader';
import PlaceholderError from '../../UI/PlaceholderError';
import { MarkdownText } from '../../UI/MarkdownText';
import Text from '../../UI/Text';
import AlertMessage from '../../UI/AlertMessage';
import { getIDEVersion } from '../../Version';
import { Column, Line } from '../../UI/Grid';
import { Divider } from '@material-ui/core';
import { ColumnStackLayout, LineStackLayout } from '../../UI/Layout';
import { IconContainer } from '../../UI/IconContainer';
import { UserPublicProfileChip } from '../../UI/User/UserPublicProfileChip';
import Window from '../../Utils/Window';
import { useExtensionUpdate, type UpdateMetadata } from './UseExtensionUpdates';
import HelpButton from '../../UI/HelpButton';
import useAlertDialog from '../../UI/Alert/useAlertDialog';
import { Accordion, AccordionHeader, AccordionBody } from '../../UI/Accordion';

export const useOutOfDateAlertDialog = (): (() => Promise<boolean>) => {
  const { showConfirmation } = useAlertDialog();
  return async (): Promise<boolean> => {
    return await showConfirmation({
      title: t`Outdated extension`,
      message: t`The extension installed in this project is not up to date.
      Consider upgrading it before reporting any issue.`,
      confirmButtonLabel: t`Close`,
      dismissButtonLabel: t`Report anyway`,
    });
  };
};

const getTransformedDescription = (extensionHeader: ExtensionHeader) => {
  if (
    extensionHeader.description.substr(
      0,
      extensionHeader.shortDescription.length
    ) === extensionHeader.shortDescription
  ) {
    return extensionHeader.description.substr(
      extensionHeader.shortDescription.length
    );
  }

  return extensionHeader.description;
};

type ExtensionDetail = {
  isAlreadyInstalled: boolean,
  isCompatible: boolean,
  canInstallExtension: boolean,
  installedExtension: gdEventsFunctionsExtension | null,
  extensionUpdate: UpdateMetadata | null,
  extensionHeader: ExtensionHeader | null,
  error: Error | null,
  onInstallExtension: () => void,
  loadExtensionheader: () => void,
  onUserReportIssue: () => Promise<void>,
  renderInstallButtonLabel: () => React.Node,
};

export const useExtensionDetail = ({
  extensionShortHeader,
  isInstalling,
  onInstall,
  project,
}: {
  extensionShortHeader:
    | ExtensionShortHeader
    | BehaviorShortHeader
    | ObjectShortHeader,
  isInstalling: boolean,
  onInstall?: () => Promise<void>,
  project: gdProject,
}): ExtensionDetail => {
  const isAlreadyInstalled: boolean = project.hasEventsFunctionsExtensionNamed(
    extensionShortHeader.name
  );

  const installedExtension = isAlreadyInstalled
    ? project.getEventsFunctionsExtension(extensionShortHeader.name)
    : null;

  const isFromStore = installedExtension
    ? installedExtension.getOriginName() === 'gdevelop-extension-store'
    : false;

  const extensionUpdate = useExtensionUpdate(project, extensionShortHeader);

  const [error, setError] = React.useState<Error | null>(null);
  const [
    extensionHeader,
    setExtensionHeader,
  ] = React.useState<ExtensionHeader | null>(null);

  const loadExtensionheader = React.useCallback(
    () => {
      setError(null);
      getExtensionHeader(extensionShortHeader).then(
        extensionHeader => {
          setExtensionHeader(extensionHeader);
        },
        error => {
          setError(error);
        }
      );
    },
    [extensionShortHeader]
  );

  React.useEffect(() => loadExtensionheader(), [loadExtensionheader]);

  const isCompatible = isCompatibleWithGDevelopVersion(
    getIDEVersion(),
    extensionShortHeader.gdevelopVersion
  );

  const canInstallExtension = !isInstalling && isCompatible;
  const onInstallExtension = React.useCallback(
    () => {
      if (canInstallExtension && onInstall) {
        if (isAlreadyInstalled) {
          let dialogText =
            'This extension is already in your project, this will install the latest version. You may have to do some adaptations to make sure your game still works. Do you want to continue?';
          if (!isFromStore)
            dialogText =
              'An other extension with the same name is already in your project. Installing this extension will overwrite your current extension. Do you want to continue?';

          const answer = Window.showConfirmDialog(dialogText);
          if (!answer) return;
          onInstall();
        } else {
          onInstall();
        }
      }
    },
    [onInstall, canInstallExtension, isAlreadyInstalled, isFromStore]
  );

  const showOutOfDateAlert = useOutOfDateAlertDialog();
  const onUserReportIssue = React.useCallback(
    async () => {
      if (extensionUpdate) {
        const shouldNotReportIssue = await showOutOfDateAlert();
        if (shouldNotReportIssue) {
          return;
        }
      }
      Window.openExternalURL(
        'https://forum.gdevelop.io/c/gdevelop-general/bugs-reports/'
      );
    },
    [extensionUpdate, showOutOfDateAlert]
  );

  const renderInstallButtonLabel = React.useCallback(
    (): React.Node =>
      !isCompatible ? (
        <Trans>Not compatible</Trans>
      ) : isAlreadyInstalled ? (
        isFromStore ? (
          extensionUpdate &&
          installedExtension &&
          extensionShortHeader.version !== installedExtension.getVersion() ? (
            extensionShortHeader.tier === 'experimental' ||
            (Window.isInWebApp() &&
              extensionShortHeader.tier === 'unofficial') ? (
              <Trans>Update (could break the project)</Trans>
            ) : (
              <Trans>Update</Trans>
            )
          ) : (
            <Trans>Re-install</Trans>
          )
        ) : (
          <Trans>Replace existing extension</Trans>
        )
      ) : (
        <Trans>Install in project</Trans>
      ),
    [
      extensionShortHeader.tier,
      extensionShortHeader.version,
      extensionUpdate,
      installedExtension,
      isAlreadyInstalled,
      isCompatible,
      isFromStore,
    ]
  );

  return React.useMemo<ExtensionDetail>(
    () => ({
      isAlreadyInstalled,
      isCompatible,
      canInstallExtension,
      installedExtension,
      extensionUpdate,
      extensionHeader,
      error,
      onInstallExtension,
      loadExtensionheader,
      onUserReportIssue,
      renderInstallButtonLabel,
    }),
    [
      isAlreadyInstalled,
      isCompatible,
      canInstallExtension,
      installedExtension,
      extensionUpdate,
      extensionHeader,
      error,
      onInstallExtension,
      loadExtensionheader,
      onUserReportIssue,
      renderInstallButtonLabel,
    ]
  );
};

type Props = {|
  extensionShortHeader:
    | ExtensionShortHeader
    | BehaviorShortHeader
    | ObjectShortHeader,
  isInstalling: boolean,
  onInstall?: () => Promise<void>,
  extensionDetail: ExtensionDetail,
  shouldDisplayButtons: boolean,
|};

const ExtensionDetailPanel = ({
  extensionShortHeader,
  extensionDetail,
  isInstalling,
  onInstall,
  shouldDisplayButtons,
}: Props): React.Node => {
  const {
    isAlreadyInstalled,
    isCompatible,
    canInstallExtension,
    installedExtension,
    extensionUpdate,
    extensionHeader,
    error,
    onInstallExtension,
    loadExtensionheader,
    onUserReportIssue,
    renderInstallButtonLabel,
  } = extensionDetail;
  const isUnofficial =
    Window.isInWebApp() && extensionShortHeader.tier === 'unofficial';
  const credits = extensionShortHeader.credits || [];

  const newBreakingChangesText = installedExtension
    ? formatBreakingChanges(
        getBreakingChanges(
          installedExtension.getVersion(),
          extensionShortHeader
        )
      )
    : null;
  const oldBreakingChangesText = installedExtension
    ? formatOldBreakingChanges(
        installedExtension.getVersion(),
        extensionShortHeader
      )
    : null;

  return (
    <ColumnStackLayout expand noMargin>
      <Line alignItems="center" noMargin>
        <IconContainer
          alt={extensionShortHeader.fullName}
          src={extensionShortHeader.previewIconUrl}
          size={64}
        />
        <Column expand>
          <Text noMargin size="body2">
            {extensionUpdate &&
            installedExtension &&
            extensionShortHeader.version !== installedExtension.getVersion() ? (
              <Trans>{`Version ${installedExtension.getVersion()} (${
                extensionShortHeader.version
              } available)`}</Trans>
            ) : (
              <Trans>{`Version ${extensionShortHeader.version}`}</Trans>
            )}
          </Text>
          <Line>
            <div style={{ flexWrap: 'wrap' }}>
              {extensionShortHeader.authors &&
                extensionShortHeader.authors.map(author => (
                  <UserPublicProfileChip
                    user={author}
                    key={author.id}
                    isClickable
                  />
                ))}
            </div>
          </Line>
        </Column>
        {shouldDisplayButtons && onInstall && (
          <Column noMargin noOverflowParent justifyContent="center">
            <LeftLoader isLoading={isInstalling} key="install">
              <RaisedButton
                id="install-extension-button"
                label={renderInstallButtonLabel()}
                primary
                onClick={onInstallExtension}
                disabled={!canInstallExtension}
              />
            </LeftLoader>
          </Column>
        )}
      </Line>
      <Text noMargin>
        {extensionHeader
          ? extensionHeader.shortDescription
          : typeof extensionShortHeader.shortDescription === 'string'
          ? extensionShortHeader.shortDescription || ''
          : ''}
      </Text>
      <Divider />
      {extensionHeader && (
        <MarkdownText
          source={getTransformedDescription(extensionHeader)}
          isStandaloneText
        />
      )}
      {extensionShortHeader.tier === 'experimental' && (
        <AlertMessage kind="warning">
          <Trans>
            This is an extension made by a community member and it only got
            through a light review by the GDevelop extension team. As such, we
            can't guarantee it meets all the quality standards of fully reviewed
            extensions.
          </Trans>
        </AlertMessage>
      )}
      {isUnofficial && (
        <AlertMessage kind="warning">
          <Trans>
            Unofficial: This extension was created by the community and has not
            been reviewed or endorsed by GDevelop. Review its source and license
            before installing it; external services may have their own terms or
            costs.
          </Trans>
        </AlertMessage>
      )}
      {isUnofficial && (
        <ColumnStackLayout noMargin>
          <Text size="sub-title">
            <Trans>Credits and license</Trans>
          </Text>
          {credits.length > 0 && (
            <Text noMargin size="body2">
              <Trans>Credits</Trans>:{' '}
              {credits.map((credit, index) => (
                <React.Fragment key={`${credit.name}-${index}`}>
                  {index > 0 ? '; ' : ''}
                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {credit.name}
                    </a>
                  ) : (
                    credit.name
                  )}
                  {credit.role === 'package-author' && (
                    <>
                      {' ('}
                      <Trans>package author</Trans>
                      {')'}
                    </>
                  )}
                  {credit.role === 'source-credit' && (
                    <>
                      {' ('}
                      <Trans>source credit</Trans>
                      {')'}
                    </>
                  )}
                </React.Fragment>
              ))}
            </Text>
          )}
          {extensionShortHeader.licenseName && (
            <Text noMargin size="body2">
              <Trans>License</Trans>: {extensionShortHeader.licenseName}
              {extensionShortHeader.licenseTextUrl && (
                <>
                  {' · '}
                  <a
                    href={extensionShortHeader.licenseTextUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Full text</Trans>
                  </a>
                </>
              )}
              {extensionShortHeader.licenseUrl && (
                <>
                  {' · '}
                  <a
                    href={extensionShortHeader.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>License source or permission</Trans>
                  </a>
                </>
              )}
              {extensionShortHeader.licenseTextSourceUrl && (
                <>
                  {' · '}
                  <a
                    href={extensionShortHeader.licenseTextSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Legal text source</Trans>
                  </a>
                </>
              )}
            </Text>
          )}
          {extensionShortHeader.authorNoticeUrl && (
            <Text noMargin size="body2">
              <a
                href={extensionShortHeader.authorNoticeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Trans>Original author notice</Trans>
              </a>
            </Text>
          )}
          {extensionShortHeader.sourceUrl && (
            <Text noMargin size="body2">
              <a
                href={extensionShortHeader.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Trans>Project source</Trans>
              </a>
              {extensionShortHeader.sourcePackageUrl && (
                <>
                  {' · '}
                  <a
                    href={extensionShortHeader.sourcePackageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Original package</Trans>
                  </a>
                </>
              )}
              {extensionShortHeader.noticeUrl && (
                <>
                  {' · '}
                  <a
                    href={extensionShortHeader.noticeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Full notices</Trans>
                  </a>
                </>
              )}
            </Text>
          )}
          {extensionShortHeader.additionalLicenses &&
            extensionShortHeader.additionalLicenses.map(additionalLicense => (
              <Text
                noMargin
                size="body2"
                key={`${additionalLicense.name}-${
                  additionalLicense.licenseName
                }`}
              >
                {additionalLicense.name}: {additionalLicense.licenseName}
                {' · '}
                <a
                  href={additionalLicense.licenseTextUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Trans>License text</Trans>
                </a>
                {' · '}
                <a
                  href={additionalLicense.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Trans>Source</Trans>
                </a>
              </Text>
            ))}
          {extensionShortHeader.externalServices &&
            extensionShortHeader.externalServices.map(service => (
              <Text noMargin size="body2" key={service.name}>
                <Trans>External service</Trans>:{' '}
                <a href={service.url} target="_blank" rel="noopener noreferrer">
                  {service.name}
                </a>
                {' — '}
                {service.notice}
              </Text>
            ))}
          {extensionShortHeader.aliasNote && (
            <Text noMargin size="body2" color="secondary">
              {extensionShortHeader.aliasNote}
            </Text>
          )}
        </ColumnStackLayout>
      )}
      {!isCompatible && (
        <AlertMessage kind="error">
          <Trans>
            Unfortunately, this extension requires a newer version of GDevelop
            to work. Update GDevelop to be able to use this extension in your
            project.
          </Trans>
        </AlertMessage>
      )}
      {!extensionHeader && !error && <PlaceholderLoader />}
      {!extensionHeader && error && (
        <PlaceholderError onRetry={loadExtensionheader}>
          <Trans>
            Can't load the extension registry. Verify your internet connection
            or try again later.
          </Trans>
        </PlaceholderError>
      )}
      {newBreakingChangesText && (
        <>
          <Text size="sub-title">
            <Trans>Breaking changes</Trans>
          </Text>
          <MarkdownText source={newBreakingChangesText} isStandaloneText />
        </>
      )}
      {oldBreakingChangesText && (
        <Accordion noMargin>
          <AccordionHeader noMargin>
            <Text size="sub-title">
              <Trans>Previous breaking changes (no longer relevant)</Trans>
            </Text>
          </AccordionHeader>
          <AccordionBody disableGutters>
            <MarkdownText source={oldBreakingChangesText} isStandaloneText />
          </AccordionBody>
        </Accordion>
      )}
      <LineStackLayout noMargin>
        {shouldDisplayButtons &&
          extensionHeader &&
          extensionHeader.helpPath && (
            <HelpButton
              key="help-button"
              helpPagePath={extensionHeader.helpPath}
            />
          )}
        {shouldDisplayButtons && isAlreadyInstalled && (
          <FlatButton
            key="report-extension"
            label={<Trans>Report an issue</Trans>}
            onClick={() => onUserReportIssue()}
          />
        )}
      </LineStackLayout>
    </ColumnStackLayout>
  );
};

export default ExtensionDetailPanel;
