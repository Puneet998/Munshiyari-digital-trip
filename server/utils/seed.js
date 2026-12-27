import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Participant from '../models/Participant.js';
import Coordinator from '../models/Coordinator.js';
import Vehicle from '../models/Vehicle.js';
import EmergencyContact from '../models/EmergencyContact.js';
import Itinerary from '../models/Itinerary.js';
import TouristPlace from '../models/TouristPlace.js';
import Responsibility from '../models/Responsibility.js';
import Task from '../models/Task.js';
import Announcement from '../models/Announcement.js';

const PARTICIPANTS_DATA = [
  { srNo: 1, fullName: 'GYAN PRAKASH MISHRA', mobileNumber: '7838189178', mobileStatus: 'Verified', department: 'Leadership', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 2, fullName: 'AGAM MISHRA', mobileStatus: 'Pending Verification', nameMismatchNote: 'Excel row 2 lists PRAGYA PRAKASH MISHRA (9628679229) — pending confirmation', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 3, fullName: 'DEEPAK MISHRA', mobileNumber: '8081989733', mobileStatus: 'Verified', department: 'Coordination', assignedResponsibility: 'Communication & Event Coordination Head', isCoordinator: true },
  { srNo: 4, fullName: 'SONA PANDEY', mobileNumber: '8077483258', mobileStatus: 'Verified', department: 'People & Culture', assignedResponsibility: 'HR & Employee Welfare Coordinator', emergencyContacts: ['7505729864', '9027936958'], isCoordinator: true },
  { srNo: 5, fullName: 'SHWETA JAISWAL', mobileNumber: '8112787859', mobileStatus: 'Verified', department: 'Finance', assignedResponsibility: 'Finance & Expense Control Head', emergencyContacts: ['7310320998', '9455127371', '8931960421'], specialHealthRequirements: 'Hot Water Bag & Warm Compress Required.', isCoordinator: true },
  { srNo: 6, fullName: 'PAWAN PANDEY', mobileNumber: '9118767834', mobileStatus: 'Verified', department: 'Navigation', assignedResponsibility: 'Route & Navigation Coordinator', emergencyContacts: ['9198620450', '7068197133'], isCoordinator: true },
  { srNo: 7, fullName: 'ATUL PRAJAPATI', mobileNumber: '8303675593', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', emergencyContacts: ['8887570352'], isCoordinator: false },
  { srNo: 8, fullName: 'ANMOL GUPTA', mobileNumber: '9918660483', mobileStatus: 'Verified', department: 'Logistics', assignedResponsibility: 'Food & Logistics Head', isCoordinator: true },
  { srNo: 9, fullName: 'HARSHIT VISHWAKARMA', mobileNumber: '8808236514', mobileStatus: 'Verified', department: 'Travel', assignedResponsibility: 'Travel Operations & Vehicle Coordination Head', isCoordinator: true },
  { srNo: 10, fullName: 'AMMAR', mobileNumber: '6394866695', mobileStatus: 'Verified', department: 'Operations', assignedResponsibility: 'Transport & Accommodation Head', isCoordinator: true },
  { srNo: 11, fullName: 'AVINASH PANDEY', mobileNumber: '9555851868', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 12, fullName: 'DEVANSH SHRIVATAV', mobileNumber: '9026413653', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 13, fullName: 'PUNEET PRAJAPATI', mobileNumber: '9936344869', mobileStatus: 'Verified', department: 'Digital & Trip Management', assignedResponsibility: 'Digital Coordination & Trip Management Lead', emergencyContacts: ['8009027677'], isCoordinator: true },
  { srNo: 14, fullName: 'SURAJ KUSHWAHA', mobileNumber: '7235025629', mobileStatus: 'Verified', department: 'Media', assignedResponsibility: 'Photography & Videography', isCoordinator: true },
  { srNo: 15, fullName: 'ANJANI PATHAK', mobileNumber: '9151315147', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', emergencyContacts: ['9044269191', '9648249372'], isCoordinator: false },
  { srNo: 16, fullName: 'AADESH KUMAR', mobileNumber: '9807565632', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 17, fullName: 'YASHAVANT YADAV', mobileNumber: '6387328093', mobileStatus: 'Verified', department: 'Safety', assignedResponsibility: 'Safety & Team Discipline Head', emergencyContacts: ['7084144754', '9984856998'], isCoordinator: true },
  { srNo: 18, fullName: 'PANKAJ PUNDIR', mobileNumber: '7819022678', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
  { srNo: 19, fullName: 'PRAGYA PRAKASH MISHRA', mobileNumber: '9628679229', mobileStatus: 'Verified', department: 'Retreat Team', assignedResponsibility: 'Participant', isCoordinator: false },
];

const COORDINATOR_DETAILS = {
  'AMMAR': {
    role: 'Transport & Accommodation Head',
    responsibilities: [
      'Tempo Traveller booking and driver coordination.',
      'Hotel/campsite booking and room arrangements.',
      'Travel itinerary, vehicle documents and backup arrangements.',
      'Confirm luggage capacity and accommodation for all 18 participants.',
    ],
  },
  'ANMOL GUPTA': {
    role: 'Food & Logistics Head',
    responsibilities: [
      'Breakfast, lunch, dinner, snacks and drinking water.',
      'Food arrangements during the journey.',
      'Required supplies and campsite coordination.',
      'Ensure food arrangements are available at the agreed times.',
    ],
  },
  'DEEPAK MISHRA': {
    role: 'Communication & Event Coordination Head',
    responsibilities: [
      'Communicate departure and reporting timings to everyone.',
      'Share itinerary and activity schedule.',
      'Coordinate team participation in activities.',
      'Ensure everyone reaches each activity on time.',
    ],
  },
  'SHWETA JAISWAL': {
    role: 'Finance & Expense Control Head',
    responsibilities: [
      'Receive and manage the approved trip budget.',
      'Maintain advance payments and expense records.',
      'Collect bills and payment proofs.',
      'Monitor expenses against the approved budget.',
      'Submit the final expense statement after the trip.',
    ],
  },
  'HARSHIT VISHWAKARMA': {
    role: 'Travel Operations & Vehicle Coordination Head',
    responsibilities: [
      'Coordinate with drivers throughout the journey.',
      'Check vehicle readiness, seating and luggage arrangements.',
      'Coordinate travel breaks, fuel stops and vehicle movement.',
      'Keep track of departure, halts and arrival.',
      'Ensure the group follows the approved travel plan.',
    ],
  },
  'PAWAN PANDEY': {
    role: 'Route & Navigation Coordinator',
    responsibilities: [
      'Prepare the route map and navigation plan.',
      'Check road conditions, weather updates and possible diversions.',
      'Identify suitable fuel stations, food stops and emergency facilities.',
      'Keep offline maps and important contact numbers available.',
      'Coordinate route updates with Harshit and Deepak.',
    ],
  },
  'YASHAVANT YADAV': {
    role: 'Safety & Team Discipline Head',
    responsibilities: [
      'Maintain headcount at departure, stops and arrival.',
      'Ensure no team member is left behind.',
      'Coordinate safety instructions and emergency contacts.',
      'Keep first-aid arrangements and emergency support contacts available.',
      'Ensure team discipline and safety at the campsite.',
    ],
  },
  'SONA PANDEY': {
    role: 'HR & Employee Welfare Coordinator',
    responsibilities: [
      'Maintain the final participant list and emergency contact details.',
      'Coordinate stay-sharing and attendance-related trip arrangements.',
      'Understand special food or health-related requirements.',
      'Support employees and ensure everyone feels included.',
    ],
  },
  'PUNEET PRAJAPATI': {
    role: 'Digital Coordination & Trip Management Lead',
    responsibilities: [
      'Manage the Munsiyari Retreat digital information platform.',
      'Share the complete itinerary, travel updates and important contact details.',
      'Make emergency contacts, nearby hospital details and coordinator information accessible to participants.',
      'Coordinate with all assigned team members for timely digital updates.',
      'Maintain digital trip information and important announcements.',
    ],
  },
  'SURAJ KUSHWAHA': {
    role: 'Photography & Videography',
    responsibilities: [
      'Handle trip photography and videography.',
      'Capture important moments, group activities and memorable experiences.',
      'Organize and maintain trip photographs and videos.',
      'Coordinate photography and video coverage during the retreat.',
    ],
  },
};

export async function seedDatabase() {
  await connectDB();

  // Replace participant & coordinator records with the verified 18-member roster
  await Participant.collection.drop().catch(() => { });
  await Participant.syncIndexes();
  await Coordinator.deleteMany({});
  await Responsibility.deleteMany({});
  await Task.deleteMany({});

  const insertedParticipants = await Participant.insertMany(PARTICIPANTS_DATA);

  const coordinatorsToInsert = insertedParticipants
    .filter((p) => p.isCoordinator && COORDINATOR_DETAILS[p.fullName])
    .map((p) => ({
      participant: p._id,
      name: p.fullName,
      role: COORDINATOR_DETAILS[p.fullName].role,
      responsibilities: COORDINATOR_DETAILS[p.fullName].responsibilities,
      mobileNumber: p.mobileNumber || 'Pending Verification',
      active: true,
    }));

  const insertedCoordinators = await Coordinator.insertMany(coordinatorsToInsert);

  const tasks = insertedCoordinators.map((c) => ({
    coordinator: c._id,
    title: `Confirm ${c.role} checklist`,
    description: c.responsibilities[0] || `Verify ${c.role} arrangements.`,
    status: 'In Progress',
    dueDate: 'Day 1',
  }));
  await Task.insertMany(tasks);

  // Upsert verified Vehicle record
  await Vehicle.findOneAndUpdate(
    { registrationNumber: 'UP 32 ST 5197' },
    {
      vehicleType: 'Force Traveller / Tourist Vehicle',
      registrationNumber: 'UP 32 ST 5197',
      driverName: 'Vijay',
      driverMobile: '9935624292',
      transportCoordinator: 'AMMAR',
      travelOpsCoordinator: 'HARSHIT VISHWAKARMA',
      routeCoordinator: 'PAWAN PANDEY',
    },
    { upsert: true, new: true }
  );

  const emergencyFacilities = [
    {
      name: 'National Emergency Helpline',
      category: 'National Emergency',
      facilityType: 'National Emergency',
      phoneNumber: '112',
      address: 'All India Emergency Response',
      instructions: 'Dial 112 for immediate police, fire, or medical emergency assistance.',
      isVerified: true,
      priority: 1,
    },
    {
      name: 'National Ambulance Service',
      category: 'Ambulance',
      facilityType: 'Emergency Ambulance',
      phoneNumber: '108',
      address: 'Uttarakhand Emergency Medical Service',
      instructions: 'Dial 108 for free emergency ambulance dispatch in Uttarakhand.',
      isVerified: true,
      priority: 2,
    },
    {
      name: 'Munsiyari Police Station',
      category: 'Police',
      facilityType: 'Police Station',
      phoneNumber: '9410392500',
      alternatePhone: '112',
      address: '36CP+4JR, Munsyari–Madkot Road, Munsyari, Uttarakhand 262554, India',
      officerName: 'SI Yogesh Kumar',
      officerDesignation: 'Published Officer Contact (District Emergency Plan)',
      coordinates: { lat: 30.0703, lng: 80.2365 },
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Munsiyari+Police+Station,+Uttarakhand+262554',
      source: 'https://cdn.s3waas.gov.in/s347d1e990583c9c67424d369f3414728e/uploads/2026/12/17969722325687.pdf',
      instructions: 'Published officer contact (SI Yogesh Kumar) from Pithoragarh District Administration emergency planning document, Dec 2026.',
      isVerified: true,
      priority: 3,
    },
    {
      name: 'Community Health Centre (CHC) Munsiyari',
      category: 'Community Health Centre',
      facilityType: 'Government Community Health Centre',
      phoneNumber: '05961-222221',
      alternatePhone: '7011030645',
      email: 'chcmunsyari@gmail.com',
      address: '368R+P23, Bazar Road, Munsyari, Uttarakhand 262554, India',
      officerName: 'Dr. Ahemad Raza',
      officerDesignation: 'Medical Officer In-Charge (MOIC)',
      coordinates: { lat: 30.0668, lng: 80.2385 },
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=CHC+Munsiyari,+Bazar+Road,+Uttarakhand+262554',
      source: 'https://pithoragarh.nic.in/public-utility/chc-munsiyari/',
      instructions: 'Official CHC telephone: 05961-222221. Published MOIC mobile: 7011030645.',
      isVerified: true,
      priority: 4,
    },
    {
      name: 'B.D. Pandey District Hospital, Pithoragarh',
      category: 'Referral Hospital',
      facilityType: 'District-Level Referral Hospital',
      phoneNumber: '05964-225687',
      address: 'Hospital Road, Pithoragarh, Uttarakhand, India',
      coordinates: { lat: 29.5829, lng: 80.2182 },
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=B.D.+Pandey+District+Hospital,+Pithoragarh,+Uttarakhand',
      source: 'https://pithoragarh.nic.in/public-utility-category/hospitals/',
      instructions: 'District-level referral hospital in Pithoragarh.',
      isVerified: true,
      priority: 5,
    },
  ];

  for (const fac of emergencyFacilities) {
    await EmergencyContact.findOneAndUpdate(
      { name: fac.name },
      fac,
      { upsert: true, new: true }
    );
  }

  await Itinerary.deleteMany({});
  await Itinerary.insertMany([
    {
      dayNumber: 1,
      date: '27 Dec 2026',
      title: 'Lucknow Assembly & Departure for Munsiyari',
      departureDetails: '08:00 PM Assembly at Goel Tower, Anora Kala, Lucknow. All 19 participants depart together after final verification.',
      importantAnnouncement: 'Meeting Point: Goel Tower, Anora Kala, Lucknow, Uttar Pradesh, India.',
      activities: [
        {
          time: '08:00 PM',
          title: 'Team Assembly (Meeting Point)',
          description: 'All 19 participants must report at the meeting point.',
          location: 'Goel Tower, Anora Kala, Lucknow, Uttar Pradesh, India',
          coordinator: 'Deepak Mishra & Yashavant Yadav',
          status: 'Scheduled',
          directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Goel+Tower,+Anora+Kala,+Lucknow,+Uttar+Pradesh,+India',
          category: 'meeting',
        },
        {
          time: 'After Assembly',
          title: 'Headcount & Luggage Loading',
          description: 'Confirm all 19 members are present, verify luggage/seating, and confirm vehicle readiness & driver coordination.',
          location: 'Goel Tower, Anora Kala, Lucknow',
          coordinator: 'Ammar & Harshit Vishwakarma',
          status: 'Scheduled',
          category: 'accommodation',
        },
        {
          time: 'After final verification',
          title: 'Departure for Munsiyari',
          description: 'The entire group will depart together for Munsiyari. Track journey progress on the Live GPS page.',
          location: 'Goel Tower, Anora Kala, Lucknow',
          coordinator: 'Harshit Vishwakarma & Pawan Pandey',
          status: 'Scheduled',
          category: 'travel',
        },
      ],
    },
    {
      dayNumber: 2,
      date: '28 Dec 2026',
      title: 'Journey & Munsiyari Retreat',
      importantAnnouncement: 'Actual arrival and activity timings may vary depending on road conditions, weather and journey progress.',
      activities: [
        {
          time: 'En-route',
          title: 'En-route Travel & Food / Refreshment Breaks',
          description: 'Necessary food and refreshment breaks coordinated along the route.',
          location: 'En-route',
          coordinator: 'Anmol Gupta & Harshit Vishwakarma',
          status: 'To Be Confirmed',
          category: 'meal',
        },
        {
          time: 'To be confirmed',
          title: 'Route & Weather Updates',
          description: 'Continuous route, road condition, and weather coordination.',
          location: 'En-route',
          coordinator: 'Pawan Pandey & Deepak Mishra',
          status: 'To Be Confirmed',
          category: 'navigation',
        },
        {
          time: 'To be confirmed',
          title: 'Munsiyari Arrival & Accommodation Arrangements',
          description: 'Check-in and room arrangements upon arrival in Munsiyari.',
          location: 'Munsiyari, Uttarakhand',
          coordinator: 'Ammar & Sona Pandey',
          status: 'To Be Confirmed',
          category: 'accommodation',
        },
        {
          time: 'To be confirmed',
          title: 'Retreat Activities & Sightseeing',
          description: 'Organized only as confirmed by the trip organizers.',
          location: 'Munsiyari, Uttarakhand',
          coordinator: 'Deepak Mishra & Suraj Kushwaha (Photography & Videography)',
          status: 'To Be Confirmed',
          category: 'other',
        },
      ],
    },
    {
      dayNumber: 3,
      date: '29 Dec 2026',
      title: 'Munsiyari Retreat & Return Journey',
      departureDetails: 'Return Journey Departure Window: 09:00 PM – 10:00 PM from Munsiyari, Uttarakhand.',
      arrivalDetails: 'Lucknow arrival time: To be confirmed.',
      activities: [
        {
          time: 'To be confirmed',
          title: 'Munsiyari Retreat Activities & Luggage Preparation',
          description: 'Retreat activities as per organizers’ confirmed schedule, followed by accommodation checkout and luggage preparation.',
          location: 'Munsiyari, Uttarakhand',
          coordinator: 'Deepak Mishra & Ammar',
          status: 'To Be Confirmed',
          category: 'accommodation',
        },
        {
          time: '09:00 PM – 10:00 PM',
          title: 'Return Journey Departure Window',
          description: 'All 19 participants assemble, complete final headcount and luggage verification, and leave together for Lucknow.',
          location: 'Munsiyari, Uttarakhand, India',
          coordinator: 'Ammar & Harshit Vishwakarma',
          status: 'Scheduled',
          directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Munsiyari,+Uttarakhand,+India',
          category: 'return',
        },
        {
          time: 'To be confirmed',
          title: 'Lucknow Arrival',
          description: 'Arrival time in Lucknow will depend on return journey progress.',
          location: 'Lucknow, Uttar Pradesh',
          coordinator: 'Harshit Vishwakarma & Yashavant Yadav',
          status: 'To Be Confirmed',
          category: 'return',
        },
      ],
    },
  ]);

  await TouristPlace.deleteMany({});
  await TouristPlace.insertMany([
    {
      name: 'Khaliya Top',
      category: 'Trekking Locations',
      description: 'A beautiful alpine meadow offering panoramic views of Panchachuli and surrounding Himalayan peaks.',
      experience: 'Mountain photography, snow experience when conditions permit, trekking and camping.',
      address: 'Khaliya Top, Munsiyari, Pithoragarh, Uttarakhand 262554',
      village: 'Balati Bend / Khaliya Dwar',
      elevation: '~3,500 metres',
      difficulty: 'Moderate',
      preparation: 'Trekking shoes, warm clothes, water, food and local guidance.',
      safetyInstructions: 'Check snow, visibility, trail and forest permissions before starting.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Khaliya+Top,+Munsiyari,+Uttarakhand+262554',
      imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Khaliya Top Zero Point',
      category: 'Mountains & Viewpoints',
      description: 'A high ridge viewpoint above the Khaliya meadow, known for expansive Himalayan views.',
      experience: 'Photography, mountain panorama and trekking.',
      address: 'Zero Point, Khaliya, Uttarakhand 262553',
      difficulty: 'Challenging',
      safetyInstructions: 'Accessed through the Khaliya trekking route; challenging in snow or poor visibility.',
      guideContact: '+91 74558 21785',
      contactVerificationStatus: 'Publicly listed – verify before calling',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Khaliya+Top+Zero+Point,+Uttarakhand+262553',
      imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Panchachuli Viewpoint',
      category: 'Mountains & Viewpoints',
      description: 'Famous viewpoint for seeing the five Panchachuli peaks.',
      experience: 'Sunrise, sunset, photography and Himalayan scenery.',
      address: 'Munsiyari, Pithoragarh, Uttarakhand 262554',
      difficulty: 'Easy',
      safetyInstructions: 'Carry warm layers, especially at sunrise and sunset.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Panchachuli+Viewpoint,+Munsiyari,+Uttarakhand+262554',
      imageUrl: 'https://images.unsplash.com/photo-1585409677983-0f6c41ca9c3b?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Kalamuni Top',
      category: 'Mountains & Viewpoints',
      description: 'Scenic mountain pass with Himalayan views and a small Kali temple.',
      experience: 'Photography, sightseeing and a short stop during the journey.',
      address: 'Kalamuni Pass, Thal–Munsiyari Road, Uttarakhand',
      difficulty: 'Easy',
      safetyInstructions: 'Check road and snow conditions during winter.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Kalamuni+Top,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Munsiyari Hill Top View Point',
      category: 'Mountains & Viewpoints',
      description: 'A scenic viewpoint overlooking the town, valley and Himalayan mountain ranges.',
      experience: 'Photography and panoramic views.',
      address: 'Munsiyari, Uttarakhand 262554',
      difficulty: 'Easy',
      guideContact: '+91 81788 30098',
      contactVerificationStatus: 'Publicly listed viewpoint contact – verify before calling',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Munsiyari+Hill+Top+View+Point,+Uttarakhand+262554',
      imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Balanti Farm / Potato Farm',
      category: 'Mountains & Viewpoints',
      description: 'Beautiful open farmland and meadows offering views of Panchachuli.',
      experience: 'Photography, short walks and nature.',
      address: 'Balanti Farm area, Munsiyari, Pithoragarh, Uttarakhand',
      difficulty: 'Easy',
      safetyInstructions: 'Verify exact navigation pin locally before visiting.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Balanti+Farm,+Munsiyari,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Birthi Falls',
      category: 'Waterfalls',
      description: 'A spectacular waterfall surrounded by forested Himalayan scenery.',
      experience: 'Photography, nature and a short sightseeing halt.',
      address: 'Birthi village, Thal–Munsiyari Road, Pithoragarh, Uttarakhand 262553',
      village: 'Birthi',
      approximateDistanceFromMunsiyari: '33–35 km from Munsiyari',
      estimatedVisitDuration: '30–60 minutes',
      difficulty: 'Easy',
      safetyInstructions: 'Wet rocks can be slippery. Avoid unsafe edges.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Birthi+Falls,+Uttarakhand+262553',
      imageUrl: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Nanda Devi Temple',
      category: 'Temples',
      description: 'A beautiful hilltop temple dedicated to Goddess Nanda Devi, with scenic mountain views.',
      experience: 'Temple visit, photography and peaceful surroundings.',
      address: 'Dana Dhar, Munsiyari, Pithoragarh, Uttarakhand 262554',
      approximateDistanceFromMunsiyari: '2–3 km from Munsiyari town',
      difficulty: 'Moderate',
      safetyInstructions: 'Respect local customs.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Nanda+Devi+Temple,+Munsiyari,+Uttarakhand+262554',
      imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Kalamuni Kali Temple',
      category: 'Temples',
      description: 'Small temple at the scenic mountain pass.',
      experience: 'Spiritual visit and sightseeing.',
      address: 'Kalamuni Pass, Thal–Munsiyari Road, Uttarakhand',
      difficulty: 'Easy',
      safetyInstructions: 'Verify exact access and opening arrangements locally.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Kalamuni+Temple,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1609948543911-7f01ff385be5?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Thamri Kund',
      category: 'Lakes & Nature',
      description: 'A peaceful forest lake surrounded by natural vegetation.',
      experience: 'Nature walk, photography and birdwatching.',
      address: 'Near Harkot village, Munsiyari, Pithoragarh, Uttarakhand 262554',
      village: 'Harkot',
      difficulty: 'Moderate',
      safetyInstructions: 'Confirm the current trail condition with local residents.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Thamri+Kund,+Munsiyari,+Uttarakhand+262554',
      imageUrl: 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Maheshwari Kund (Mehsar Kund)',
      category: 'Lakes & Nature',
      description: 'A quiet pond surrounded by forest, known for local legends and peaceful scenery.',
      experience: 'Short nature walk and photography.',
      address: 'Sarmoli ridge / Munsiyari, Pithoragarh, Uttarakhand',
      village: 'Sarmoli',
      difficulty: 'Moderate',
      safetyInstructions: 'Verify the precise access route and map pin locally.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Maheshwari+Kund,+Munsiyari,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Darkot Village',
      category: 'Cultural Heritage',
      description: 'Traditional Shauka village known for handwoven woollen shawls, carpets and local craftsmanship.',
      experience: 'Village walk, local culture, traditional weaving and shopping.',
      address: 'Darkot village, Munsiyari region, Pithoragarh, Uttarakhand',
      village: 'Darkot',
      approximateDistanceFromMunsiyari: '5–6 km from Munsiyari town',
      difficulty: 'Easy',
      safetyInstructions: 'Respect residents’ privacy and ask permission before taking photographs.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Darkot+Village,+Munsiyari,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Tribal Heritage Museum',
      category: 'Cultural Heritage',
      description: 'Museum documenting the history and culture of the Shauka/Bhotia community, including traditional clothing, tools and trade-related artefacts.',
      experience: 'Cultural learning and heritage.',
      address: 'Nanasem / Tiksen area, Munsiyari, Pithoragarh, Uttarakhand',
      difficulty: 'Easy',
      safetyInstructions: 'Opening hours and entry arrangements must be confirmed before visiting.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Tribal+Heritage+Museum,+Munsiyari,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1566127444979-b3d2b654e3d7?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Harkot Village & Waterfall',
      category: 'Waterfalls',
      description: 'Rural Himalayan scenery and natural surroundings.',
      experience: 'Village exploration and nature photography.',
      address: 'Harkot village, Munsiyari region, Pithoragarh, Uttarakhand',
      village: 'Harkot',
      difficulty: 'Moderate',
      safetyInstructions: 'Verify local trail access before visiting.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Harkot+Village,+Munsiyari,+Uttarakhand',
      imageUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Milam Glacier',
      category: 'Multi-day Expeditions',
      description: 'Major high-altitude glacier expedition in the Johar Valley. Not a casual day trip.',
      address: 'Johar Valley, Munsiyari, Pithoragarh, Uttarakhand',
      difficulty: 'Expedition',
      isExpedition: true,
      safetyInstructions: 'Requires multi-day expedition planning, permits, and experienced local guides.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Milam+Glacier,+Uttarakhand',
    },
    {
      name: 'Ralam Glacier',
      category: 'Multi-day Expeditions',
      description: 'Remote high-altitude glacier trek in Pithoragarh district. Not a casual day trip.',
      address: 'Ralam Valley, Pithoragarh, Uttarakhand',
      difficulty: 'Expedition',
      isExpedition: true,
      safetyInstructions: 'Requires multi-day expedition planning and experienced local guides.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Ralam+Glacier,+Uttarakhand',
    },
    {
      name: 'Namik Glacier',
      category: 'Multi-day Expeditions',
      description: 'Multi-day Himalayan glacier trek near Munsiyari. Not a casual day trip.',
      address: 'Namik, Pithoragarh, Uttarakhand',
      difficulty: 'Expedition',
      isExpedition: true,
      safetyInstructions: 'Requires multi-day expedition planning and experienced local guides.',
      mapNavigationUrl: 'https://www.google.com/maps/search/?api=1&query=Namik+Glacier,+Uttarakhand',
    },
  ]);
  await mongoose.disconnect();
}

if (process.argv[1]?.endsWith('seed.js')) {
  seedDatabase().catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}
