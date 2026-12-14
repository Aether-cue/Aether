// @flow
import type {
  AssetShortHeader,
  PublicAssetPack,
  PublicAssetPacks,
} from '../Utils/GDevelopServices/Asset';
import type { PrivateAssetPackListingData } from '../Utils/GDevelopServices/Shop';
import {
  filterAssetsFromPaidPublicAssetPacks,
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
  prices: Array<{ value: number }>,
  creditPrices: Array<{ amount: number }>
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
    const freePack = makePrivateAssetPackListingData([{ value: 0 }], [
      { amount: 0 },
    ]);
    const paidInMoneyPack = makePrivateAssetPackListingData(
      [{ value: 499 }],
      []
    );
    const paidInCreditsPack = makePrivateAssetPackListingData([], [
      { amount: 10 },
    ]);

    expect(isPrivateAssetPackFree(freePack)).toBe(true);
    expect(isPrivateAssetPackFree(paidInMoneyPack)).toBe(false);
    expect(isPrivateAssetPackFree(paidInCreditsPack)).toBe(false);
    expect(isSellableListingFree(freePack)).toBe(true);
    expect(isSellableListingFree(paidInMoneyPack)).toBe(false);
    expect(isSellableListingFree(paidInCreditsPack)).toBe(false);
    expect(isSellableListingFree({ prices: [] })).toBe(true);
  });
});
