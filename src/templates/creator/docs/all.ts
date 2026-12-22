// Every Creator template doc, as plain imports in file-name order (same order import.meta.glob gave), so node/esbuild QA bundles work too.
import type { TemplateDoc } from '../../../engine/doc/types';
import newin from './cr-newin.json';
import newinStatus from './cr-newin-status916.json';
import restock from './cr-restock.json';
import restockFeed from './cr-restock-feed45.json';
import offerFeed from './offer-feed45.json';
import offerReel from './offer-reel916.json';
import offerStatus from './offer-status916.json';
import pricesFeed from './prices-feed45.json';
import pricesStatus from './prices-status916.json';
import loveFeed from './love-feed45.json';
import loveStatus from './love-status916.json';
import baFeed from './ba-feed45.json';
import baReel from './ba-reel916.json';

import reelReel from './reel-reel916.json';
import reelStatus from './reel-status916.json';
import festFeed from './fest-feed45.json';
import festStatus from './fest-status916.json';

export const DOCS: TemplateDoc[] = [newinStatus, newin, restockFeed, restock, offerFeed, offerReel, offerStatus, pricesFeed, pricesStatus, loveFeed, loveStatus, baFeed, baReel, reelReel, reelStatus, festFeed, festStatus] as unknown as TemplateDoc[];
