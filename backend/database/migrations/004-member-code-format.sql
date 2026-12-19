UPDATE members
   SET member_code = CONCAT('NK-', SUBSTRING(member_code, 4, 4), '-', LPAD(CAST(SUBSTRING_INDEX(member_code, '-', -1) AS UNSIGNED), 3, '0'))
 WHERE member_code REGEXP '^NK-[0-9]{4}-[0-9]{1,5}$';
