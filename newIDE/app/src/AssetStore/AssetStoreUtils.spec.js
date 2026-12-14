// @flow
import type {
  AssetShortHeader,
  PublicAssetPack,
  PublicAssetPacks,
} from '../Utils/GDevelopServices/Asset';
import type { PrivateAssetPackListingData } from '../Utils/GDevelopServices/Shop';
import {
  filterAssetsFromPaidPublicAssetPacks,
  getAssetPackTiles,
  isPrivateAssetPackClaimableForFree,
  isPrivateAssetPackFree,
  isPublicAssetPackFree,
  isSellableListingFree,
} from './AssetStoreUtils';

const makePublicAssetPack = (
  tag: string,
  userFriendlyPrice: ?string
): PublicAssetPack => ({
  name: tag,
  tag,
  thumbnailUrl: '',
  assetsCount: 1,
  userFriendlyPrice,
  categories: [],
  authors: [],
  licenses: [],
});

const makeAssetShortHeader = (
  id: string,
  tags: Array<string>
): AssetShortHeader => ({
  id,
  name: id,
  shortDescription: '',
  previewImageUrls: [],
  tags,
  license: '',
  objectType: '',
  animationsCount: 0,
  maxFramesCount: 0,
  width: 0,
  height: 0,
  dominantColors: [],
});

const makePrivateAssetPackListingData = (
  prices: Array<{ value: number, usageType: string }>,
  creditPrices: Array<{ amount: number, usageType: string }>
): PrivateAssetPackListingData =>
  // The helper only inspects the two price arrays.
  (({ prices, creditPrices }: any): PrivateAssetPackListingData);

describe('Asset Store free product filters', () => {
  it('treats public packs without a displayed price as free', () => {
    expect(isPublicAssetPackFree(makePublicAssetPack('free-pack', null))).toBe(
      true
    );
    expect(
      isPublicAssetPackFree(makePublicAssetPack('paid-pack', '$4.99'))
    ).toBe(false);
  });

  it('removes public assets whose first tag identifies a paid pack', () => {
    const publicAssetPacks: PublicAssetPacks = {
      starterPacks: [
        makePublicAssetPack('free-pack', null),
        makePublicAssetPack('paid-pack', '$4.99'),
      ],
    };
    const assets = [
      makeAssetShortHeader('free-asset', ['free-pack', 'characters']),
      makeAssetShortHeader('paid-asset', ['paid-pack', 'characters']),
      makeAssetShortHeader('unpacked-asset', ['other-tag']),
    ];

    expect(
      filterAssetsFromPaidPublicAssetPacks(assets, publicAssetPacks).map(
        asset => asset.id
      )
    ).toEqual(['free-asset', 'unpacked-asset']);
  });

  it('treats a private pack as free only when money and credit prices are zero', () => {
    const freePack = makePrivateAssetPackListingData(
      [{ value: 0, usageType: 'personal' }],
      [{ amount: 0, usageType: 'personal' }]
    );
    const paidInMoneyPack = makePrivateAssetPackListingData(
      [{ value: 499, usageType: 'personal' }],
      []
    );
    const paidInCreditsPack = makePrivateAssetPackListingData([], [
      { amount: 10, usageType: 'personal' },
    ]);
    const missingFreeCreditOption = makePrivateAssetPackListingData(
      [{ value: 0, usageType: 'personal' }],
      []
    );
    const mismatchedUsageType = makePrivateAssetPackListingData(
      [{ value: 0, usageType: 'personal' }],
      [{ amount: 0, usageType: 'commercial' }]
    );

    expect(isPrivateAssetPackFree(freePack)).toBe(true);
    expect(isPrivateAssetPackClaimableForFree(freePack)).toBe(true);
    expect(isPrivateAssetPackFree(paidInMoneyPack)).toBe(false);
    expect(isPrivateAssetPackFree(paidInCreditsPack)).toBe(false);
    expect(isPrivateAssetPackClaimableForFree(missingFreeCreditOption)).toBe(
      false
    );
    expect(isPrivateAssetPackClaimableForFree(mismatchedUsageType)).toBe(
      false
    );
    expect(isSellableListingFree(freePack)).toBe(true);
    expect(isSellableListingFree(paidInMoneyPack)).toBe(false);
    expect(isSellableListingFree(paidInCreditsPack)).toBe(false);
    expect(isSellableListingFree({ prices: [] })).toBe(true);
  });

  it('does not display archived paid packs in the web asset store', () => {
    const assetPackTiles = getAssetPackTiles({
      allPrivateAssetPackListingDatas: [],
      displayedPrivateAssetPackListingDatas: [],
      onPrivateAssetPackSelection: () => {},
      receivedAssetPacks: [{ id: 'previously-purchased-pack' }],
    });

    expect(assetPackTiles.allAssetPackStandAloneTiles).toEqual([]);
    expect(assetPackTiles.allAssetPackBundleTiles).toEqual([]);
  });
});
