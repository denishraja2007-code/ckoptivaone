-- 1. Update year labels for all existing subjects to match new 4-year scheme
UPDATE public.subjects
SET year = 'THIRD YEAR'
WHERE year = 'PRE FINAL YEAR';

UPDATE public.subjects
SET year = 'FOURTH YEAR'
WHERE year = 'FINAL YEAR';

-- 2. Update year labels for all existing materials to match new 4-year scheme
UPDATE public.materials
SET year = 'THIRD YEAR'
WHERE year = 'PRE FINAL YEAR';

UPDATE public.materials
SET year = 'FOURTH YEAR'
WHERE year = 'FINAL YEAR';

-- 3. Delete all existing CSE subjects so we can replace them
DELETE FROM public.subjects
WHERE department_id = (SELECT id FROM public.departments WHERE name = 'CSE');

-- 4. Insert new CSE subjects
INSERT INTO public.subjects (department_id, year, semester, subject_code, subject_name)
SELECT d.id, s.year, s.sem, s.code, s.sname
FROM public.departments d
JOIN (VALUES
 -- Semester I (FIRST YEAR)
 ('CSE','FIRST YEAR',1,'HS3152','Professional English – I'),
 ('CSE','FIRST YEAR',1,'MA3151','Matrices and Calculus'),
 ('CSE','FIRST YEAR',1,'PH3151','Engineering Physics'),
 ('CSE','FIRST YEAR',1,'CY3151','Engineering Chemistry'),
 ('CSE','FIRST YEAR',1,'GE3151','Problem Solving and Python Programming'),
 ('CSE','FIRST YEAR',1,'GE3152','Heritage of Tamils'),
 ('CSE','FIRST YEAR',1,'GE3171','Problem Solving and Python Programming Laboratory'),
 ('CSE','FIRST YEAR',1,'BS3171','Physics and Chemistry Laboratory'),
 ('CSE','FIRST YEAR',1,'GE3172','English Laboratory'),
 
 -- Semester II (FIRST YEAR)
 ('CSE','FIRST YEAR',2,'HS3252','Professional English – II'),
 ('CSE','FIRST YEAR',2,'MA3251','Statistics and Numerical Methods'),
 ('CSE','FIRST YEAR',2,'PH3256','Physics for Information Science'),
 ('CSE','FIRST YEAR',2,'BE3251','Basic Electrical and Electronics Engineering'),
 ('CSE','FIRST YEAR',2,'GE3251','Engineering Graphics'),
 ('CSE','FIRST YEAR',2,'CS3251','Programming in C'),
 ('CSE','FIRST YEAR',2,'GE3252','Tamils and Technology'),
 ('CSE','FIRST YEAR',2,'GE3271','Engineering Practices Laboratory'),
 ('CSE','FIRST YEAR',2,'CS3271','Programming in C Laboratory'),
 
 -- Semester III (SECOND YEAR)
 ('CSE','SECOND YEAR',3,'MA3354','Discrete Mathematics'),
 ('CSE','SECOND YEAR',3,'CS3351','Digital Principles and Computer Organization'),
 ('CSE','SECOND YEAR',3,'CS3352','Foundations of Data Science'),
 ('CSE','SECOND YEAR',3,'CS3301','Data Structures'),
 ('CSE','SECOND YEAR',3,'CS3391','Object Oriented Programming'),
 ('CSE','SECOND YEAR',3,'CS3311','Data Structures Laboratory'),
 ('CSE','SECOND YEAR',3,'CS3381','Object Oriented Programming Laboratory'),
 ('CSE','SECOND YEAR',3,'CS3361','Data Science Laboratory'),
 ('CSE','SECOND YEAR',3,'GE3361','Professional Development'),
 
 -- Semester IV (SECOND YEAR)
 ('CSE','SECOND YEAR',4,'CS3452','Theory of Computation'),
 ('CSE','SECOND YEAR',4,'CS3491','Artificial Intelligence and Machine Learning'),
 ('CSE','SECOND YEAR',4,'CS3492','Database Management Systems'),
 ('CSE','SECOND YEAR',4,'CS3401','Algorithms'),
 ('CSE','SECOND YEAR',4,'CS3451','Introduction to Operating Systems'),
 ('CSE','SECOND YEAR',4,'GE3451','Environmental Sciences and Sustainability'),
 ('CSE','SECOND YEAR',4,'CS3461','Operating Systems Laboratory'),
 ('CSE','SECOND YEAR',4,'CS3481','Database Management Systems Laboratory'),
 
 -- Semester V (THIRD YEAR)
 ('CSE','THIRD YEAR',5,'CS3591','Computer Networks'),
 ('CSE','THIRD YEAR',5,'CS3501','Compiler Design'),
 ('CSE','THIRD YEAR',5,'CB3491','Cryptography and Cyber Security'),
 ('CSE','THIRD YEAR',5,'CS3551','Distributed Computing'),
 
 -- Semester VI (THIRD YEAR)
 ('CSE','THIRD YEAR',6,'CCS356','Object-Oriented Software Engineering'),
 ('CSE','THIRD YEAR',6,'CS3691','Embedded Systems and IoT'),
 
 -- Semester VII (FOURTH YEAR)
 ('CSE','FOURTH YEAR',7,'GE3791','Human Values and Ethics'),
 ('CSE','FOURTH YEAR',7,'CS3711','Summer Internship'),
 
 -- Semester VIII (FOURTH YEAR)
 ('CSE','FOURTH YEAR',8,'CS3811','Project Work / Internship')
) AS s(dept, year, sem, code, sname) ON s.dept = d.name;
