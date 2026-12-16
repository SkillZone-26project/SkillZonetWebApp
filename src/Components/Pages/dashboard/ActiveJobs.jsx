import React, { useEffect, useState } from "react";
import {
  LuMessageCircle,
  LuMapPin,
  LuClock4,
  LuCircleCheckBig,
} from "react-icons/lu";
import { IoCallOutline } from "react-icons/io5";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "https://skillzonet-backend-auth-v1.onrender.com";

const ActiveJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchActiveJobs = async () => {
      try {
        const artisanId = localStorage.getItem("artisanId");
        const token = localStorage.getItem("token");

        if (!artisanId) {
          throw new Error("Artisan ID not found. Please log in again.");
        }

        if (!token) {
          throw new Error(
            "Authentication token not found. Please log in again.",
          );
        }

        const response = await axios.get(
          `${API_BASE_URL}/api/artisans/jobs/ongoing/${artisanId}?page=1&limit=10`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        setJobs(response.data.data?.ongoingJobs || []);
        setTotalCount(response.data.data?.totalCount || 0);
      } catch (error) {
        console.error("Error fetching active jobs:", error);

        setError(
          error.response?.data?.message ||
            error.message ||
            "Failed to fetch active jobs.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchActiveJobs();
  }, []);

  // Format job type
  const formatLabel = (value) => {
    if (!value) return "";

    return value
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  // Format scheduled date and time
  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not scheduled";
    }

    return parsedDate.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "Not scheduled";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not scheduled";
    }

    return parsedDate.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Format job budget
  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-NG");
  };

  return (
    <main className="pt-[85px]">
      <div>
        {/* Section 1 */}
        <div className="text-[16px] text-textGray font-normal">
          <p>
            <span>{totalCount}</span> active
          </p>
          <p>jobs</p>
        </div>

        {/* Loading */}
        {loading && (
          <p className="text-textGray mt-5">Loading active jobs...</p>
        )}

        {/* Error */}
        {!loading && error && <p className="text-red-500 mt-5">{error}</p>}

        {/* Empty Jobs */}
        {!loading && !error && jobs.length === 0 && (
          <p className="text-textGray mt-5">
            You currently have no active jobs.
          </p>
        )}

        {/* Section 2 */}
        {!loading && !error && (
          <div>
            {jobs.map((job) => {
              const isAssigned = job.status === "ASSIGNED";
              console.log("FULL JOB DATA:", job);
              console.log("CLIENT DATA:", job.user);

              return (
                <div
                  key={job.id}
                  className="w-full min-w-0 border p-4 rounded-lg mt-[16px]"
                >
                  {/* Client Information */}
                  <div className="flex justify-between items-start gap-2">
                    <div className="profile flex items-center gap-3 min-w-0">
                      <div>
                        <img
                          src="https://res.cloudinary.com/dqtyrjpeh/image/upload/v1771441211/Primitive.img_3_qcvm8i.png"
                          alt="Client"
                          className="w-[48px] h-[48px] rounded-[24px]"
                        />
                      </div>

                      <div>
                        <p className="text-[16px] sm:text-[18px] font-semibold text-textColor break-words">
                          {job.user?.fullName || "Client"}
                        </p>

                        <p className="text-[14px] font-normal text-textGray">
                          Client
                        </p>
                      </div>
                    </div>

                    {/* Job Status */}
                    <span
                      className={`shrink-0 px-2 min-w-[75px] h-[22px] text-white text-[11px] sm:text-[12px] font-medium rounded-[8px] flex items-center justify-center ${
                        isAssigned ? "bg-[#F0B100]" : "bg-[#00C950]"
                      }`}
                    >
                      {isAssigned ? "Assigned" : "In Progress"}
                    </span>
                  </div>

                  {/* Job Title */}
                  <p className="mt-[41px]">
                    {formatLabel(job.jobType)} - {job.title}
                  </p>

                  {/* Location and Schedule */}
                  <div className="flex flex-col sm:flex-row sm:gap-4 min-w-0">
                    <div className="left mt-[5px] w-full sm:flex-1 min-w-0">
                      <div className="flex items-center gap-[10px] text-[14px] mt-[14px]">
                        <LuMapPin className="text-textGray" />

                        <p className="text-textColor min-w-0 break-words">
                          {[job.address, job.city, job.state]
                            .filter(Boolean)
                            .join(", ") || "Location unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="right w-full sm:flex-1 min-w-0 mt-[14px]">
                      <div className="flex items-center gap-[10px] text-[14px]">
                        <LuClock4 className="text-textGray" />

                        <p className="text-textColor break-words">
                          {formatDate(job.scheduledAt)} -{" "}
                          {formatTime(job.scheduledAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Job Details */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-t mt-[15px] pt-[10px]">
                    {/* Job Price */}
                    <p className="text-[18px] text-textColor font-semibold shrink-0">
                      ₦<span>{formatAmount(job.budgetAmount)}</span>
                    </p>

                    {/* Action Buttons */}
                    <div className="buttons grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto min-w-0">
                      <button className="text-[13px] sm:text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-2 h-[40px] w-full sm:w-[76px] border">
                        <IoCallOutline />
                        <p>Call</p>
                      </button>

                      <button
                        onClick={() =>
                          navigate("/dashboard/messages", {
                            state: {
                              recipientId: job.user.id,
                            },
                          })
                        }
                        className="text-[13px] sm:text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-2 h-[40px] w-full sm:w-[111px] border"
                      >
                        <LuMessageCircle />
                        <p>Message</p>
                      </button>

                      <button className="col-span-2 sm:col-span-1 bg-black text-white text-[13px] sm:text-[14px] font-medium w-full sm:w-[141px] h-[40px] flex items-center justify-center rounded-[8px] gap-2">
                        <LuCircleCheckBig />

                        <span>{isAssigned ? "Start Job" : "Complete Job"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default ActiveJobs;

// import React from "react";
// import {
//   LuMessageCircle,
//   LuMapPin,
//   LuClock4,
//   LuCircleCheckBig,
// } from "react-icons/lu";
// import { IoCallOutline } from "react-icons/io5";
// import { TiLocationArrowOutline } from "react-icons/ti";

// const API_BASE_URL = "https://skillzonet-backend-auth-v1.onrender.com";

// const ActiveJobs = () => {
//   return (
//     <>
//       <main className="pt-[85px]">
//         <div>
//           {/* Section 1 */}
//           <div className="text-[16px] text-textGray font-normal">
//             <p>
//               <span>2</span> active
//             </p>
//             <p>jobs</p>
//           </div>

//           {/* Section 2 */}
//           <div>
//             {/* Card 1 */}
//             <div className="border p-4 rounded-lg">
//               <div>
//                 <div className="flex justify-between">
//                   <div className="profile flex gap-[16px]">
//                     <div className="">
//                       <img
//                         src="https://res.cloudinary.com/dqtyrjpeh/image/upload/v1771441211/Primitive.img_3_qcvm8i.png"
//                         className="w-[48px] h-[48px] rounded-[24px]"
//                       />
//                     </div>
//                     <div>
//                       <p className="text-[18px] font-semibold text-textColor">
//                         Sarah Johnson
//                       </p>
//                       <p className="text-[14px] font-normal text-textGray">
//                         Client
//                       </p>
//                     </div>
//                   </div>
//                   {/* Botton */}
//                   <button className="w-[94px] h-[22px] bg-[#F0B100] text-white text-[12px] font-medium rounded-[8px] items-center justify-center">
//                     On The Way
//                   </button>
//                 </div>
//               </div>
//               {/* step 2 */}
//               <p className="mt-[41px]">Plumbing - Kitchen Sink Repair</p>
//               <div className="flex">
//                 <div className="left mt-[5px] w-[519px] gap-[10px]">
//                   <div className="flex items-center gap-[10px] text-[14px] mt-[14px]">
//                     <LuMapPin
//                       className="text-textGray
//           "
//                     />

//                     <p className="text-textColor">Lekki, Lagos</p>
//                   </div>
//                 </div>
//                 <div className="right w-[519px]">
//                   <div className="flex items-center gap-[10px] text-[14px]">
//                     <LuClock4
//                       className="text-textGray
//           "
//                     />
//                     <p className="text-textColor">14:00</p>
//                   </div>
//                 </div>
//               </div>

//               {/* ETA: 15 mins */}
//               <div className="text-[#1447E6] border border-[#BEDBFF] bg-[#EFF6FF] w-full h-[46px] flex gap-[10px] rounded-[10px] items-center pl-[10px] mt-[15px] text-[14px] font-medium">
//                 <TiLocationArrowOutline />
//                 <p>ETA: 15 mins</p>
//               </div>

//               <div className="flex justify-between border-t mt-[10px] pt-[5px]">
//                 <p className="text-[18px] text-textColor font-semibold">
//                   ₦<span>18,000</span>
//                 </p>
//                 <div className="buttons  flex gap-[10px]">
//                   <button className="text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-[10px] w-[76px] border ">
//                     <IoCallOutline />
//                     <p>Call</p>
//                   </button>
//                   <button className="text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-[10px] w-[111px] border ">
//                     <LuMessageCircle />
//                     <p>Message</p>
//                   </button>
//                   <button className="bg-black text-white text-[14px] font-medium w-[110px] h-[40px] flex items-center justify-center rounded-[8px] gap-[10px]">
//                     <LuCircleCheckBig />
//                     <span>Start Job</span>
//                   </button>
//                 </div>
//               </div>
//             </div>
//             {/* Card 2 */}
//             <div className="border p-4 rounded-lg mt-[16px]">
//               <div>
//                 <div className="flex justify-between">
//                   <div className="profile flex gap-[16px]">
//                     <div className="">
//                       <img
//                         src="https://res.cloudinary.com/dqtyrjpeh/image/upload/v1771441211/Primitive.img_3_qcvm8i.png"
//                         className="w-[48px] h-[48px] rounded-[24px]"
//                       />
//                     </div>
//                     <div>
//                       <p className="text-[18px] font-semibold text-textColor">
//                         Chioma Nwosu
//                       </p>
//                       <p className="text-[14px] font-normal text-textGray">
//                         Client
//                       </p>
//                     </div>
//                   </div>
//                   {/* Botton */}
//                   <button className="w-[94px] h-[22px] bg-[#00C950] text-white text-[12px] font-medium rounded-[8px] items-center justify-center">
//                     In Progress
//                   </button>
//                 </div>
//               </div>
//               {/* step 2 */}
//               <p className="mt-[41px]">Plumbing - Bathroom Faucet Replacement</p>
//               <div className="flex">
//                 <div className="left mt-[5px] w-[519px] gap-[10px]">
//                   <div className="flex items-center gap-[10px] text-[14px] mt-[14px]">
//                     <LuMapPin
//                       className="text-textGray
//           "
//                     />

//                     <p className="text-textColor">Yaba, Lagos</p>
//                   </div>
//                 </div>
//                 <div className="right w-[519px]">
//                   <div className="flex items-center gap-[10px] text-[14px]">
//                     <LuClock4
//                       className="text-textGray
//           "
//                     />
//                     <p className="text-textColor">10:00</p>
//                   </div>
//                 </div>
//               </div>

//               {/* Job Progress */}
// <div>
//   <div className="text-textColor w-full  flex justify-between mt-[15px] text-[14px] font-medium">
//     <p>Job Progress</p>
//     <p>60%</p>
//   </div>

//   <div className="w-full h-[8px] bg-textGray rounded-full overflow-hidden">
//     <div className="h-full bg-black rounded-full" style={{ width: "60%" }}></div>
//   </div>
// </div>

// {/* Job Ends */}
//               <div className="flex justify-between border-t mt-[10px] pt-[5px]">
//                 <p className="text-[18px] text-textColor font-semibold">
//                   ₦<span>12,000</span>
//                 </p>
//                 <div className="buttons  flex gap-[10px]">
//                   <button className="text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-[10px] w-[76px] border ">
//                     <IoCallOutline />
//                     <p>Call</p>
//                   </button>
//                   <button className="text-[14px] font-medium flex items-center justify-center rounded-[8px] gap-[10px] w-[111px] border ">
//                     <LuMessageCircle />
//                     <p>Message</p>
//                   </button>
//                   <button className="bg-black text-white text-[14px] font-medium w-[141px] h-[40px] flex items-center justify-center rounded-[8px] gap-[10px]">
//                     <LuCircleCheckBig />
//                     <span>Complete Job</span>
//                   </button>
//                 </div>
//               </div>
//             </div>
//             {/* Card Stop */}
//           </div>

//         </div>
//       </main>
//     </>
//   );
// };

// export default ActiveJobs;
