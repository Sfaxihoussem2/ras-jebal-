-- Remove restaurant, cafe, and patisserie directory entries from the database.
-- Château Vert (RJ-0002) is intentionally retained. Happy Food is not part of
-- this seed list and is additionally protected by the name condition below.
-- Reservation history and customer records are intentionally left untouched.

START TRANSACTION;

DELETE bn
FROM business_names AS bn
INNER JOIN businesses AS b ON b.id = bn.businessId
WHERE b.externalId IN ('RJ-0003', 'RJ-0004', 'RJ-0007', 'RJ-0008', 'RJ-0011', 'RJ-0066', 'RJ-0067', 'RJ-0068', 'RJ-0069', 'RJ-0070', 'RJ-0071', 'RJ-0072', 'RJ-0073', 'RJ-0074', 'RJ-0075', 'RJ-0076', 'RJ-0077', 'RJ-0078', 'RJ-0079', 'RJ-0080', 'RJ-0081', 'RJ-0082', 'RJ-0083', 'RJ-0084', 'RJ-0085', 'RJ-0086', 'RJ-0087', 'RJ-0088', 'RJ-0089', 'RJ-0090', 'RJ-0091', 'RJ-0101')
  AND LOWER(b.name) NOT LIKE '%happy food%'
  AND LOWER(b.name) NOT LIKE '%château vert%'
  AND LOWER(b.name) NOT LIKE '%chateau vert%';

DELETE FROM businesses
WHERE externalId IN ('RJ-0003', 'RJ-0004', 'RJ-0007', 'RJ-0008', 'RJ-0011', 'RJ-0066', 'RJ-0067', 'RJ-0068', 'RJ-0069', 'RJ-0070', 'RJ-0071', 'RJ-0072', 'RJ-0073', 'RJ-0074', 'RJ-0075', 'RJ-0076', 'RJ-0077', 'RJ-0078', 'RJ-0079', 'RJ-0080', 'RJ-0081', 'RJ-0082', 'RJ-0083', 'RJ-0084', 'RJ-0085', 'RJ-0086', 'RJ-0087', 'RJ-0088', 'RJ-0089', 'RJ-0090', 'RJ-0091', 'RJ-0101')
  AND LOWER(name) NOT LIKE '%happy food%'
  AND LOWER(name) NOT LIKE '%château vert%'
  AND LOWER(name) NOT LIKE '%chateau vert%';

COMMIT;
