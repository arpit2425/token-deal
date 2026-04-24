export const IX_DISCRIMINATOR = {
  makeOffer: Buffer.from([214, 98, 97, 35, 59, 12, 44, 178]),
  takeOffer: Buffer.from([128, 156, 242, 207, 237, 192, 103, 240]),
  refundOffer: Buffer.from([2, 96, 183, 251, 63, 208, 46, 46]),
};

export const ACCOUNT_DISCRIMINATOR = {
  Offer: Buffer.from([215, 88, 60, 71, 170, 162, 73, 229]),
};
