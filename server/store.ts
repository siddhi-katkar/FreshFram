import fs from 'fs';
import path from 'path';
import { getEnv } from './config/env.ts';
import { logger } from './config/logger.ts';
import { formatIstShort, formatIstTimestamp } from './utils/time.ts';
import type { MarketplaceDatabase } from './types.ts';

export { formatIstShort, formatIstTimestamp };

function getDbPaths(): { dataDir: string; dbPath: string } {
  const dataDir = getEnv().dataDir;
  return { dataDir, dbPath: path.join(dataDir, 'freshfram-db.json') };
}

function createInitialSeed(): MarketplaceDatabase {
  return {
    nextRequestSeq: 2052,
    nextSupportSeq: 413,
    nextListingSeq: 110,
    users: [
      {
        id: 'CUST_ANJALI',
        name: 'Anjali Kulkarni',
        phone: '+91 98230 11420',
        email: 'anjali.kulkarni@nashik.in',
        role: 'customer',
        serviceArea: 'Gangapur Road, Nashik',
        status: 'active',
        createdAt: '2026-10-12T08:00:00.000Z',
      },
      {
        id: 'CUST_ROHAN',
        name: 'Rohan Joshi',
        phone: '+91 98221 77410',
        email: 'rohan.joshi@nashik.in',
        role: 'customer',
        serviceArea: 'Panchavati, Nashik',
        status: 'active',
        createdAt: '2026-11-01T09:30:00.000Z',
      },
      {
        id: 'USER_DESHMUKH',
        name: 'Suresh Deshmukh',
        phone: '+91 94222 33101',
        email: 'deshmukh.krishi@freshfram.in',
        role: 'farmer',
        serviceArea: 'Panchavati, Nashik',
        farmerId: 'FARMER_DESHMUKH',
        status: 'active',
        createdAt: '2026-10-05T07:00:00.000Z',
      },
      {
        id: 'USER_SONAWANE',
        name: 'Rajesh Sonawane',
        phone: '+91 94222 44202',
        email: 'sonawane.orchards@freshfram.in',
        role: 'farmer',
        serviceArea: 'Dindori Road, Nashik',
        farmerId: 'FARMER_SONAWANE',
        status: 'active',
        createdAt: '2026-10-08T07:00:00.000Z',
      },
      {
        id: 'USER_PAWAR',
        name: 'Vikram Pawar',
        phone: '+91 94222 55303',
        email: 'pawar.agro@freshfram.in',
        role: 'farmer',
        serviceArea: 'Panchavati, Nashik',
        farmerId: 'FARMER_PAWAR',
        status: 'active',
        createdAt: '2026-10-10T07:00:00.000Z',
      },
      {
        id: 'USER_KULKARNI',
        name: 'Madhav Kulkarni',
        phone: '+91 94222 66404',
        email: 'kulkarni.grain@freshfram.in',
        role: 'farmer',
        serviceArea: 'Nashik Road',
        farmerId: 'FARMER_KULKARNI',
        status: 'active',
        createdAt: '2026-10-15T07:00:00.000Z',
      },
      {
        id: 'USER_JADHAV',
        name: 'Prakash Jadhav',
        phone: '+91 94222 77505',
        email: 'jadhav.veg@freshfram.in',
        role: 'farmer',
        serviceArea: 'Gangapur Road, Nashik',
        farmerId: 'FARMER_JADHAV',
        status: 'active',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'USER_SHINDE',
        name: 'Nitin Shinde',
        phone: '+91 94222 88606',
        email: 'shinde.vineyard@freshfram.in',
        role: 'farmer',
        serviceArea: 'Dindori Road, Nashik',
        farmerId: 'FARMER_SHINDE',
        status: 'active',
        createdAt: '2026-12-02T11:00:00.000Z',
      },
      {
        id: 'ADMIN_PRIYA',
        name: 'Priya Deshpande',
        phone: '+91 90000 10001',
        email: 'ops.priya@freshfram',
        role: 'admin',
        serviceArea: 'Gangapur Road, Nashik',
        status: 'active',
        createdAt: '2026-10-01T06:00:00.000Z',
      },
    ],
    farmers: [
      {
        id: 'FARMER_DESHMUKH',
        userId: 'USER_DESHMUKH',
        farmName: 'Deshmukh Krishi Farm',
        ownerName: 'Suresh Deshmukh',
        locality: 'Panchavati',
        distanceKm: 3.2,
        primaryProduce: 'Leafy greens & okra',
        description:
          'Certified local grower near Panchavati cultivating daily-cut fenugreek, coriander, and tender bhindi. Morning harvest ready for shed pickup or local drop.',
        approvedSince: 'Oct 2026',
        responseTimeText: 'Typical farmer response time: under 1 hour',
        approvalStatus: 'approved',
      },
      {
        id: 'FARMER_SONAWANE',
        userId: 'USER_SONAWANE',
        farmName: 'Sonawane Orchards',
        ownerName: 'Rajesh Sonawane',
        locality: 'Dindori Road',
        distanceKm: 6.4,
        primaryProduce: 'Grapes & pomegranates',
        description:
          'Family-run 12-acre vineyard cultivating Sonaka grapes and Bhagwa pomegranates. Pickup available daily 8:00 AM – 6:00 PM IST; evening drop available within Gangapur & Panchavati.',
        approvedSince: 'Oct 2026',
        responseTimeText: 'Typical farmer response time: under 2 hours',
        approvalStatus: 'approved',
      },
      {
        id: 'FARMER_PAWAR',
        userId: 'USER_PAWAR',
        farmName: 'Pawar Agro',
        ownerName: 'Vikram Pawar',
        locality: 'Makhmalabad',
        distanceKm: 4.8,
        primaryProduce: 'Onions & tomatoes',
        description:
          'Direct farm-gate supply from Makhmalabad Naka Shed #4. Cured Nashik red onions and field-ripened Desi tomatoes sorted daily.',
        approvedSince: 'Dec 2026',
        responseTimeText: 'Typical farmer response time: under 2 hours',
        approvalStatus: 'approved',
      },
      {
        id: 'FARMER_KULKARNI',
        userId: 'USER_KULKARNI',
        farmName: 'Kulkarni Grain & Veg',
        ownerName: 'Madhav Kulkarni',
        locality: 'Sinnar Phata',
        distanceKm: 8.1,
        primaryProduce: 'Jowar & seasonal herbs',
        description:
          'Stone-cleaned Shalu white jowar sorghum and aromatic seasonal coriander bunches from Sinnar Phata.',
        approvedSince: 'Nov 2026',
        responseTimeText: 'Typical farmer response time: under 3 hours',
        approvalStatus: 'approved',
      },
      {
        id: 'FARMER_JADHAV',
        userId: 'USER_JADHAV',
        farmName: 'Jadhav Vegetable Growers',
        ownerName: 'Prakash Jadhav',
        locality: 'Satpur',
        distanceKm: 5.0,
        primaryProduce: 'Tomatoes, brinjal, spinach',
        description: 'Smallholder vegetable farm in Satpur MIDC agricultural belt.',
        responseTimeText: 'Pending verification',
        approvalStatus: 'pending',
      },
      {
        id: 'FARMER_SHINDE',
        userId: 'USER_SHINDE',
        farmName: 'Shinde Vineyard Collective',
        ownerName: 'Nitin Shinde',
        locality: 'Ozar Road',
        distanceKm: 11.2,
        primaryProduce: 'Thompson grapes, raisins',
        description: 'Ozar Road grower collective offering fresh Thompson seedless grapes and sun-dried raisins.',
        responseTimeText: 'Pending verification',
        approvalStatus: 'pending',
      },
    ],
    listings: [
      {
        id: 'FF-L101',
        farmerId: 'FARMER_PAWAR',
        title: 'Nashik Red Onions',
        category: 'vegetables',
        description:
          'Well-cured, deep crimson Nashik red onions harvested and graded at Makhmalabad. Ideal for household kitchen storage with crisp outer skin.',
        priceInr: 38,
        unit: 'kg',
        availableQty: 45,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: 'Pickup or drop',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrBmnSFCrd9A7bFf-DlDWytON8kTUoaMDa76fe5lFgbAzj2tlSx1CwFO1Zd4r-xKWbkIViifTxy5Ymo6DqDerxx8reK9ejZx6zWleR3sdCBPr92ge00aoXWCj6OqNiPofS9qMIasC_0JtdcEa_GNLX86nQZgJx1r9WQjs6q8YuwlP7zoJsE6GfIlcnYTPRVXS2e-oJ1sxxCrIbDATCG5scceoJ3l_XehAn_RpkHmF6qKCvSeBTnXB6LsYXoOYQ',
        imageAlt: 'Fresh Nashik red onions in a woven basket',
        updatedLabel: 'Updated 1h ago',
        updatedAtIso: '2026-12-03T07:30:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L108',
        farmerId: 'FARMER_SONAWANE',
        title: 'Sonaka Seedless Grapes',
        category: 'fruits',
        description:
          'Crisp, elongated green Sonaka seedless grapes harvested at dawn from our Dindori Road vineyard. Sorted in clean ventilated crates for same-day pickup or local Nashik drop.',
        priceInr: 95,
        unit: 'kg',
        availableQty: 28,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: 'Farm Pickup (Dindori Road)',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrC0bXUurWVrwJAmyEu8sVcIj40R8n0dVSYNQJnxDJb7s38z3eUc2w7CX2zq10mBh-ZAHMnpd96EZd4ycGExoXt0Af8E61esiDmO2tgp77FrhEL04-MQRKgsD3CpAMex3rmg_waiyUR9Kt1hxr6Zer-cuDoFVEx5S92UpS3lcm68y4GBOEd27YX0Gi6KdSQqYlsVE8ThRTW160AjscOxZLkL2MgcFBBid4NqZC3DVvpjmQNSm4OJI7g5',
        imageAlt: 'Fresh green Sonaka seedless grapes in a wooden crate',
        updatedLabel: 'Updated Today, 07:15 AM IST',
        updatedAtIso: '2026-12-03T01:45:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L103',
        farmerId: 'FARMER_PAWAR',
        title: 'Desi Farm Tomatoes',
        category: 'vegetables',
        description:
          'Tangy, thin-skinned Desi tomatoes picked ripe from the vine at Makhmalabad. Packed in breathable crates for same-day farm gate collection.',
        priceInr: 32,
        unit: 'kg',
        availableQty: 60,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup',
        fulfilmentNote: 'Farm pickup',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrACP3pUNlOTC-CeY4dxM1U0Gyf5ZXkvMhu9D1FHLOX871_PEjM-vr3htcghXQcrLVUR33rN6CdwAOUThpY-3dXPUnGc1jFH5X8uRkwqSoXJUQ82oHDBDRMMp8Da2LAHdi70xCicUoR2CHEO9ipVQydr8m_48kf3_B_WYTzBg9c8lChS9cTQtBOJG2Yv45ST4Zxb14FSu8ZWUzHlMO1RuGh1HsEtil1chF1g9-bCdkAJv9o4',
        imageAlt: 'Ripe red Desi tomatoes freshly harvested',
        updatedLabel: 'Updated 2h ago',
        updatedAtIso: '2026-12-03T06:30:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L104',
        farmerId: 'FARMER_DESHMUKH',
        title: 'Fresh Methi Bunches',
        category: 'leafy',
        description:
          'Aromatic dawn-cut fenugreek (methi) bunches washed with clean well water and tied in generous household bundles at Deshmukh Krishi Farm.',
        priceInr: 25,
        unit: 'bunch',
        availableQty: 7,
        status: 'Low Stock',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: 'Farm pickup or local drop',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
        imageAlt: 'Freshly tied bunches of green fenugreek methi leaves',
        updatedLabel: 'Today, 06:30 AM IST',
        updatedAtIso: '2026-12-03T01:00:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L105',
        farmerId: 'FARMER_SONAWANE',
        title: 'Bhagwa Pomegranates',
        category: 'fruits',
        description:
          'Deep ruby Bhagwa pomegranates grown on drip irrigation along Dindori Road. Sweet soft seeds, hand-sorted into 1 kg lots.',
        priceInr: 140,
        unit: 'kg',
        availableQty: 19,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: 'Pickup or drop',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrCT1DPdJmDUZ9H56kfz4lyuRZgJu40TLrfMgJVfPJZbggcjtUvI0UzrYIgn2Fj1jr7Xo5F2f-GAcr97OGMILhbveMigXF5meTm7cn850us1tVkRPgA7siWdyPNnj7yK6dvPoDCOiU4jsAIMJURYpZqOmUzJADU1Eg2x5fkvhmtk4NTCbkkzZgp7oRFJ4DEstx7C8WZdHD4ClzWyaSkmBORlPot9vnAI3aaxU3MJK5YIIwPV-NFYvgXwH2H6Eiri',
        imageAlt: 'Deep red Bhagwa pomegranates with ruby arils',
        updatedLabel: 'Updated 3h ago',
        updatedAtIso: '2026-12-03T05:30:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L106',
        farmerId: 'FARMER_KULKARNI',
        title: 'Fresh Coriander',
        category: 'leafy',
        description:
          'Fragrant green coriander bunches with roots intact for longer kitchen freshness. Harvested early morning in Sinnar Phata.',
        priceInr: 20,
        unit: 'bunch',
        availableQty: 32,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: 'Pickup or drop',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrCxWV99cQ-kwTjJ_qGq6XCgAWQfDqJbY5-wucCKEVLczMGffQwcN1DR-OO6LBv-j0jBjdjft-I11RwLW2prVrdgppk1KoIzvFih5_Plid_x1uadoZjI7zKcorZy6pa7tgJDffOsHH2oO__N_d8zUyz2XLuCJecEqxThgSvr25pCvQrAGXWY2cOZ7gAgtsQsMxAncgIEYDRNdarceEjlQ95Lu5-ypYM-OGkApJkKGsdAgIH1OwcK_2fo-Q',
        imageAlt: 'Fresh green coriander bunches tied with twine',
        updatedLabel: 'Updated Today, 07:45 AM IST',
        updatedAtIso: '2026-12-03T02:15:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L107',
        farmerId: 'FARMER_DESHMUKH',
        title: 'Tender Green Bhindi',
        category: 'vegetables',
        description:
          'Crisp, tender green okra (bhindi) pods picked young for home cooking. Today’s harvest sold out; next harvest scheduled tomorrow morning.',
        priceInr: 55,
        unit: 'kg',
        availableQty: 0,
        status: 'Paused',
        fulfilmentOptions: 'Farm Pickup',
        fulfilmentNote: 'Next harvest tomorrow 06:00 AM',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrCxjV6XRFAGiTp57JYl5LquNlZfp-qG85rUgjoGUB6_GYdiSBNEvLzKdCT3K-bGmrXcCaRtDTcQUdwMeWzlf-6cecudsW3HishNo3wyOf7EHrAM4cLkTtaJg8b-ajpaFW2Zq5YdPJ2VOEBWljKlJ_RJBuenbHyAnKVT4pCyTm22o7hMlhJmH27uv38eLH-txTzo6XcaHMKJo_7iKXQWpP60o_HJg8ZXTWvWH1JEdHt8HdVDmsM',
        imageAlt: 'Fresh tender green okra bhindi pods in a woven basket',
        updatedLabel: 'Yesterday, 06:00 PM IST',
        updatedAtIso: '2026-12-02T12:30:00.000Z',
        moderationHidden: false,
      },
      {
        id: 'FF-L109',
        farmerId: 'FARMER_KULKARNI',
        title: 'Shalu White Jowar',
        category: 'grains',
        description:
          'Sun-dried, machine-cleaned Shalu white jowar (sorghum) grain directly from Sinnar rainfed plots. Minimum request 5 kg recommended for grain sacks.',
        priceInr: 52,
        unit: 'kg',
        availableQty: 120,
        minOrderQty: 5,
        status: 'Available',
        fulfilmentOptions: 'Farm Pickup / Local Drop',
        fulfilmentNote: '5 kg min',
        imageUrl:
          'https://lh3.googleusercontent.com/aida/ALJJyrCDltdD5cx9w-BKF4fslQkUF8z-NMU9uEUJ-Ney6ACoymjiIcFJLC8c0sG54hJ6PujGxt5pazYV_mVSOhfC28lkfps5MrvLj4igkRUEZ_ZCOhQraZacNXOAOV-6r5XLQKi4MtBuA6gupmM_-NIoJhj5bCSdryQLCBz5XwBqJP-Y6zkW_aD8Ai1YhiHJZEYAIZK_dUDBYMztLQDrP91AZE6EJH9n1LnOb3g7uMMptIe44ZphVy7B',
        imageAlt: 'Clean white jowar sorghum grains in a burlap sack',
        updatedLabel: 'Updated Yesterday',
        updatedAtIso: '2026-12-02T11:00:00.000Z',
        moderationHidden: false,
      },
    ],
    requests: [
      {
        id: 'FF-2049',
        listingId: 'FF-L101',
        listingTitleSnapshot: 'Nashik Red Onions',
        listingImageSnapshot:
          'https://lh3.googleusercontent.com/aida/ALJJyrBmnSFCrd9A7bFf-DlDWytON8kTUoaMDa76fe5lFgbAzj2tlSx1CwFO1Zd4r-xKWbkIViifTxy5Ymo6DqDerxx8reK9ejZx6zWleR3sdCBPr92ge00aoXWCj6OqNiPofS9qMIasC_0JtdcEa_GNLX86nQZgJx1r9WQjs6q8YuwlP7zoJsE6GfIlcnYTPRVXS2e-oJ1sxxCrIbDATCG5scceoJ3l_XehAn_RpkHmF6qKCvSeBTnXB6LsYXoOYQ',
        farmerId: 'FARMER_PAWAR',
        farmerNameSnapshot: 'Pawar Agro',
        farmerLocalitySnapshot: 'Makhmalabad',
        customerId: 'CUST_ANJALI',
        customerNameSnapshot: 'Anjali Kulkarni',
        customerAreaSnapshot: 'Gangapur Road',
        quantity: 5,
        unitSnapshot: 'kg',
        unitPriceInrSnapshot: 38,
        totalInrSnapshot: 190,
        fulfilmentMethod: 'Farm Gate Pickup',
        customerNote: 'Will arrive after 5 PM',
        confirmedFulfilmentTitle: 'Confirmed Fulfilment: Farm Gate Pickup',
        confirmedFulfilmentDetails: 'Makhmalabad Naka Shed #4 • Today, 5:00 PM – 6:30 PM IST • Pay at pickup',
        status: 'accepted',
        createdAtLabel: 'Today, 08:10 AM IST',
        createdAtIso: '2026-12-03T02:40:00.000Z',
        events: [
          {
            id: 'EVT-1',
            requestId: 'FF-2049',
            fromStatus: 'new',
            toStatus: 'pending',
            actorId: 'CUST_ANJALI',
            actorName: 'Anjali Kulkarni',
            actorRole: 'customer',
            note: 'Purchase request submitted',
            timestampLabel: 'Today, 08:10 AM IST',
            timestampIso: '2026-12-03T02:40:00.000Z',
          },
          {
            id: 'EVT-2',
            requestId: 'FF-2049',
            fromStatus: 'pending',
            toStatus: 'accepted',
            actorId: 'USER_PAWAR',
            actorName: 'Pawar Agro',
            actorRole: 'farmer',
            note: 'Confirmed pickup at Makhmalabad Naka Shed #4',
            timestampLabel: 'Today, 08:35 AM IST',
            timestampIso: '2026-12-03T03:05:00.000Z',
          },
        ],
      },
      {
        id: 'FF-2050',
        listingId: 'FF-L108',
        listingTitleSnapshot: 'Sonaka Seedless Grapes',
        listingImageSnapshot:
          'https://lh3.googleusercontent.com/aida/ALJJyrC0bXUurWVrwJAmyEu8sVcIj40R8n0dVSYNQJnxDJb7s38z3eUc2w7CX2zq10mBh-ZAHMnpd96EZd4ycGExoXt0Af8E61esiDmO2tgp77FrhEL04-MQRKgsD3CpAMex3rmg_waiyUR9Kt1hxr6Zer-cuDoFVEx5S92UpS3lcm68y4GBOEd27YX0Gi6KdSQqYlsVE8ThRTW160AjscOxZLkL2MgcFBBid4NqZC3DVvpjmQNSm4OJI7g5',
        farmerId: 'FARMER_SONAWANE',
        farmerNameSnapshot: 'Sonawane Orchards',
        farmerLocalitySnapshot: 'Dindori Road',
        customerId: 'CUST_ANJALI',
        customerNameSnapshot: 'Anjali Kulkarni',
        customerAreaSnapshot: 'Gangapur Road',
        quantity: 2,
        unitSnapshot: 'kg',
        unitPriceInrSnapshot: 95,
        totalInrSnapshot: 190,
        fulfilmentMethod: 'Farm Pickup (Dindori Road)',
        customerNote: 'Today around 5:30 PM IST',
        status: 'pending',
        createdAtLabel: 'Today, 09:05 AM IST',
        createdAtIso: '2026-12-03T03:35:00.000Z',
        events: [
          {
            id: 'EVT-3',
            requestId: 'FF-2050',
            fromStatus: 'new',
            toStatus: 'pending',
            actorId: 'CUST_ANJALI',
            actorName: 'Anjali Kulkarni',
            actorRole: 'customer',
            note: 'Purchase request submitted',
            timestampLabel: 'Today, 09:05 AM IST',
            timestampIso: '2026-12-03T03:35:00.000Z',
          },
        ],
      },
      {
        id: 'FF-2031',
        listingId: 'FF-L104',
        listingTitleSnapshot: 'Fresh Methi Bunches',
        listingImageSnapshot:
          'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
        farmerId: 'FARMER_DESHMUKH',
        farmerNameSnapshot: 'Deshmukh Krishi Farm',
        farmerLocalitySnapshot: 'Panchavati',
        customerId: 'CUST_ANJALI',
        customerNameSnapshot: 'Anjali Kulkarni',
        customerAreaSnapshot: 'Gangapur Road',
        quantity: 4,
        unitSnapshot: 'bunch',
        unitPriceInrSnapshot: 25,
        totalInrSnapshot: 100,
        fulfilmentMethod: 'Farm Gate Pickup',
        customerNote: 'Morning pickup',
        confirmedFulfilmentTitle: 'Confirmed Fulfilment: Farm Gate Pickup',
        confirmedFulfilmentDetails: 'Panchavati Farm Shed • Completed 1 Dec 2026',
        status: 'fulfilled',
        createdAtLabel: 'Completed 1 Dec 2026',
        createdAtIso: '2026-12-01T04:00:00.000Z',
        events: [
          {
            id: 'EVT-4',
            requestId: 'FF-2031',
            fromStatus: 'new',
            toStatus: 'fulfilled',
            actorId: 'USER_DESHMUKH',
            actorName: 'Deshmukh Krishi Farm',
            actorRole: 'farmer',
            note: 'Completed 1 Dec 2026',
            timestampLabel: '1 Dec 2026',
            timestampIso: '2026-12-01T11:00:00.000Z',
          },
        ],
      },
      {
        id: 'FF-2051',
        listingId: 'FF-L104',
        listingTitleSnapshot: 'Fresh Methi Bunches',
        listingImageSnapshot:
          'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
        farmerId: 'FARMER_DESHMUKH',
        farmerNameSnapshot: 'Deshmukh Krishi Farm',
        farmerLocalitySnapshot: 'Panchavati',
        customerId: 'CUST_ANJALI',
        customerNameSnapshot: 'Anjali Kulkarni',
        customerAreaSnapshot: 'Gangapur Road',
        quantity: 4,
        unitSnapshot: 'bunch',
        unitPriceInrSnapshot: 25,
        totalInrSnapshot: 100,
        fulfilmentMethod: 'Farm Pickup',
        customerNote: 'Evening farm pickup around 5:30 PM if available.',
        status: 'pending',
        createdAtLabel: '08:40 AM IST',
        createdAtIso: '2026-12-03T03:10:00.000Z',
        events: [
          {
            id: 'EVT-5',
            requestId: 'FF-2051',
            fromStatus: 'new',
            toStatus: 'pending',
            actorId: 'CUST_ANJALI',
            actorName: 'Anjali Kulkarni',
            actorRole: 'customer',
            note: 'Evening farm pickup around 5:30 PM if available.',
            timestampLabel: '08:40 AM IST',
            timestampIso: '2026-12-03T03:10:00.000Z',
          },
        ],
      },
      {
        id: 'FF-2048',
        listingId: 'FF-L104',
        listingTitleSnapshot: 'Fresh Methi Bunches',
        listingImageSnapshot:
          'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
        farmerId: 'FARMER_DESHMUKH',
        farmerNameSnapshot: 'Deshmukh Krishi Farm',
        farmerLocalitySnapshot: 'Panchavati',
        customerId: 'CUST_ROHAN',
        customerNameSnapshot: 'Rohan Joshi',
        customerAreaSnapshot: 'Panchavati',
        quantity: 3,
        unitSnapshot: 'bunch',
        unitPriceInrSnapshot: 25,
        totalInrSnapshot: 75,
        fulfilmentMethod: 'Farm Pickup',
        customerNote: 'Can collect from Panchavati shed before noon.',
        status: 'pending',
        createdAtLabel: '07:55 AM IST',
        createdAtIso: '2026-12-03T02:25:00.000Z',
        events: [
          {
            id: 'EVT-6',
            requestId: 'FF-2048',
            fromStatus: 'new',
            toStatus: 'pending',
            actorId: 'CUST_ROHAN',
            actorName: 'Rohan Joshi',
            actorRole: 'customer',
            note: 'Can collect from Panchavati shed before noon.',
            timestampLabel: '07:55 AM IST',
            timestampIso: '2026-12-03T02:25:00.000Z',
          },
        ],
      },
    ],
    supportCases: [
      {
        id: 'SUP-410',
        referenceId: '#FF-2049',
        reporterId: 'CUST_ANJALI',
        reporterName: 'Anjali Kulkarni',
        category: 'Pickup / Fulfilment coordination',
        description: 'Confirming shed #4 landmark near Makhmalabad Naka for 5:30 PM pickup.',
        status: 'Open',
        owner: 'Nashik Ops',
        createdAtLabel: '2026-12-03 08:45 IST',
        createdAtIso: '2026-12-03T03:15:00.000Z',
      },
    ],
    auditEvents: [
      {
        id: 'AUD-101',
        timestampLabel: '2026-12-03 08:15 IST',
        timestampIso: '2026-12-03T02:45:00.000Z',
        actor: 'ops.priya@freshfram',
        action: 'Farmer Approved: Pawar Agro',
        targetType: 'farmer',
        targetId: 'FARMER_PAWAR',
        reason: 'Verified Nashik farm address & ID',
      },
    ],
  };
}

let memoryDb: MarketplaceDatabase | null = null;
let loadedDbPath: string | null = null;

/** Clears cached DB state (used when switching data directory in tests). */
export function resetDbCache(): void {
  memoryDb = null;
  loadedDbPath = null;
}

/** Resets and writes the initial Nashik pilot seed data to disk. */
export function seedDatabase(): { dbPath: string; db: MarketplaceDatabase } {
  const { dbPath } = getDbPaths();
  const db = createInitialSeed();
  saveDb(db);
  return { dbPath, db };
}

export function getDb(): MarketplaceDatabase {
  const { dataDir, dbPath } = getDbPaths();
  if (memoryDb && loadedDbPath === dbPath) return memoryDb;
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, 'utf-8');
      memoryDb = JSON.parse(raw) as MarketplaceDatabase;
      loadedDbPath = dbPath;
      return memoryDb;
    }
  } catch (err) {
    logger.warn('Could not load persisted DB, using seed', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
  memoryDb = createInitialSeed();
  loadedDbPath = dbPath;
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: MarketplaceDatabase): void {
  const { dataDir, dbPath } = getDbPaths();
  memoryDb = db;
  loadedDbPath = dbPath;
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const tmpPath = `${dbPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpPath, dbPath);
  } catch (err) {
    logger.warn('Failed to persist DB to disk', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export function appendAudit(
  db: MarketplaceDatabase,
  actor: string,
  action: string,
  targetType: 'farmer' | 'listing' | 'request' | 'support' | 'auth',
  targetId: string,
  reason: string
): void {
  const now = new Date();
  db.auditEvents.unshift({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestampLabel: formatIstTimestamp(now),
    timestampIso: now.toISOString(),
    actor,
    action,
    targetType,
    targetId,
    reason,
  });
}
