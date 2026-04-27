import { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

import {
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Activity,
  ChevronRight,
  Search,
  Repeat2,
  Wallet,
  History,
  Filter,
  User,
} from "lucide-react";

import "./Dashboard.css";

/* ───────── helpers ───────── */

function formatDate(iso) {
  const d = new Date(iso);

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatRelative(iso) {
  const sec = Math.floor(
    (Date.now() - new Date(iso)) / 1000
  );

  if (sec < 60) return "just now";
  if (sec < 3600)
    return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400)
    return `${Math.floor(sec / 3600)}h ago`;

  return `${Math.floor(sec / 86400)}d ago`;
}

function parseCreatedAt(value) {
  if (!value) return new Date(0);

  if (value?.seconds) {
    return new Date(value.seconds * 1000);
  }

  return new Date(value);
}

/* ───────── status config ───────── */

const STATUS_CFG = {
  completed: {
    label: "Completed",
    Icon: CheckCircle,
    color: "#10b981",
    bg: "rgba(16,185,129,.12)",
  },

  pending: {
    label: "Pending",
    Icon: Clock,
    color: "#f59e0b",
    bg: "rgba(245,158,11,.12)",
  },

  "verification-pending": {
    label: "Pending",
    Icon: Clock,
    color: "#f59e0b",
    bg: "rgba(245,158,11,.12)",
  },

  processing: {
    label: "Processing",
    Icon: RefreshCw,
    color: "#6366f1",
    bg: "rgba(99,102,241,.12)",
  },

  rejected: {
    label: "Rejected",
    Icon: XCircle,
    color: "#ef4444",
    bg: "rgba(239,68,68,.12)",
  },
};

/* ───────── components ───────── */

function StatusBadge({
  status,
}) {
  const cfg =
    STATUS_CFG[status] ||
    STATUS_CFG.pending;

  const { Icon } = cfg;

  return (
    <span
      className="db-badge"
      style={{
        "--c": cfg.color,
        "--bg": cfg.bg,
      }}
    >
      <Icon size={11} />
      {cfg.label}
    </span>
  );
}

function DirectionPill({
  direction,
}) {
  const isCF =
    direction ===
    "crypto-to-fiat";

  return (
    <span
      className={`db-dir ${
        isCF
          ? "db-dir--cf"
          : "db-dir--fc"
      }`}
    >
      {isCF ? (
        <ArrowUpRight size={11} />
      ) : (
        <ArrowDownLeft size={11} />
      )}

      {isCF
        ? "Crypto → Fiat"
        : "Fiat → Crypto"}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  colorClass,
}) {
  return (
    <div
      className={`db-stat db-stat--${colorClass}`}
    >
      <div className="db-stat__icon">
        <Icon size={20} />
      </div>

      <div className="db-stat__body">
        <span className="db-stat__label">
          {label}
        </span>

        <strong className="db-stat__value">
          {value}
        </strong>

        {sub && (
          <span className="db-stat__sub">
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/* ───────── MAIN ───────── */

export default function Dashboard() {
  const { user } =
    useAuth();

  const navigate =
    useNavigate();

  const [
    exchanges,
    setExchanges,
  ] =
    useState([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    search,
    setSearch,
  ] =
    useState("");

  const [
    statusFilter,
    setStatusFilter,
  ] =
    useState("all");

  const [
    dirFilter,
    setDirFilter,
  ] =
    useState("all");

  /* FIREBASE LOAD */
  useEffect(() => {
    async function loadData() {
      if (!user) {
        navigate("/login");
        return;
      }

      try {
        setLoading(true);

        const q = query(
          collection(
            db,
            "transactions"
          ),
          where(
            "email",
            "==",
            user.email
          )
        );

        const snap =
          await getDocs(q);

        const rows =
          snap.docs.map(
            (docSnap) => {
              const item =
                docSnap.data();

              const createdDate =
                parseCreatedAt(
                  item.createdAt
                );

              return {
                exchangeId:
                  item.exchangeId ||
                  docSnap.id,

                direction:
                  item.direction,

                status:
                  item.status ||
                  "pending",

                submittedAt:
                  createdDate.toISOString(),

                _createdAt:
                  createdDate.getTime(),

                sendingDetails:
                  item.sendingDetails ||
                  [],

                receivingDetails:
                  item.receivingDetails ||
                  [],
              };
            }
          );

        /* newest first */
        rows.sort(
          (a, b) =>
            b._createdAt -
            a._createdAt
        );

        setExchanges(
          rows
        );
      } catch (error) {
        console.error(
          error
        );

        setExchanges([]);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [
    user,
    navigate,
  ]);

  /* STATS */
  const stats =
    useMemo(() => {
      const total =
        exchanges.length;

      const completed =
        exchanges.filter(
          (e) =>
            e.status ===
            "completed"
        ).length;

      const pending =
        exchanges.filter(
          (e) =>
            e.status ===
              "pending" ||
            e.status ===
              "processing" ||
            e.status ===
              "verification-pending"
        ).length;

      const rejected =
        exchanges.filter(
          (e) =>
            e.status ===
            "rejected"
        ).length;

      const cryptoToFiat =
        exchanges.filter(
          (e) =>
            e.direction ===
            "crypto-to-fiat"
        ).length;

      const fiatToCrypto =
        exchanges.filter(
          (e) =>
            e.direction ===
            "fiat-to-crypto"
        ).length;

      const successRate =
        total
          ? Math.round(
              (completed /
                total) *
                100
            )
          : 0;

      return {
        total,
        completed,
        pending,
        rejected,
        cryptoToFiat,
        fiatToCrypto,
        successRate,
      };
    }, [exchanges]);

  /* FILTER */
  const filtered =
    useMemo(() => {
      return exchanges.filter(
        (ex) => {
          const q =
            search.toLowerCase();

          const matchSearch =
            !q ||
            ex.exchangeId
              .toLowerCase()
              .includes(q);

          const matchStatus =
            statusFilter ===
              "all" ||
            ex.status ===
              statusFilter;

          const matchDir =
            dirFilter ===
              "all" ||
            ex.direction ===
              dirFilter;

          return (
            matchSearch &&
            matchStatus &&
            matchDir
          );
        }
      );
    }, [
      exchanges,
      search,
      statusFilter,
      dirFilter,
    ]);

  const userInitial =
    user?.email
      ?.charAt(0)
      ?.toUpperCase() ||
    "U";

  return (
    <div className="db">
      <div className="db__inner">

        <header className="db__header">
          <div className="db__header-left">

            <div className="db__avatar">
              {userInitial}
            </div>

            <div>
              <h1 className="db__greeting">
                My Dashboard
              </h1>

              <p className="db__email">
                <User size={13} />
                {user?.email}
              </p>
            </div>

          </div>

          <Link
            to="/"
            className="db__new-btn"
          >
            <Repeat2 size={16} />
            New Exchange
          </Link>
        </header>

        <section className="db__stats">

          <StatCard
            icon={History}
            label="Total Exchanges"
            value={stats.total}
            sub="All time"
            colorClass="pink"
          />

          <StatCard
            icon={CheckCircle}
            label="Completed"
            value={
              stats.completed
            }
            sub={`${stats.successRate}% success rate`}
            colorClass="green"
          />

          <StatCard
            icon={Clock}
            label="Pending / Processing"
            value={stats.pending}
            sub="Awaiting confirmation"
            colorClass="amber"
          />

          <StatCard
            icon={XCircle}
            label="Rejected"
            value={
              stats.rejected
            }
            sub="Needs resubmission"
            colorClass="red"
          />

          <StatCard
            icon={
              ArrowUpRight
            }
            label="Crypto → Fiat"
            value={
              stats.cryptoToFiat
            }
            sub="Sell exchanges"
            colorClass="indigo"
          />

          <StatCard
            icon={
              ArrowDownLeft
            }
            label="Fiat → Crypto"
            value={
              stats.fiatToCrypto
            }
            sub="Buy exchanges"
            colorClass="teal"
          />

        </section>

        <section className="db__history">

          <div className="db__history-head">

            <div className="db__history-title">
              <Activity size={18} />
              <h2>
                Exchange History
              </h2>

              <span className="db__count-pill">
                {
                  filtered.length
                }
              </span>
            </div>

            <div className="db__filters">

              <label className="db__search-wrap">
                <Search size={14} />

                <input
                  className="db__search"
                  placeholder="Search by ID"
                  value={search}
                  onChange={(
                    e
                  ) =>
                    setSearch(
                      e.target
                        .value
                    )
                  }
                />
              </label>

              <label className="db__select-wrap">
                <Filter size={13} />

                <select
                  className="db__select"
                  value={
                    statusFilter
                  }
                  onChange={(
                    e
                  ) =>
                    setStatusFilter(
                      e.target
                        .value
                    )
                  }
                >
                  <option value="all">
                    All Status
                  </option>

                  <option value="completed">
                    Completed
                  </option>

                  <option value="pending">
                    Pending
                  </option>

                  <option value="processing">
                    Processing
                  </option>

                  <option value="rejected">
                    Rejected
                  </option>
                </select>
              </label>

            </div>

          </div>

          {loading ? (
            <div className="db__empty">
              <div className="db-spinner" />
              <p>
                Loading...
              </p>
            </div>
          ) : filtered.length ===
            0 ? (
            <div className="db__empty">
              <Wallet size={44} />
              <p>
                No exchanges found.
              </p>
            </div>
          ) : (
            <div className="db__table-wrap">

              <table className="db__table">

                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Type</th>
                    <th>Sending</th>
                    <th>Receiving</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>

                  {filtered.map(
                    (ex) => {
                      const sendAmt =
                        ex.sendingDetails.find(
                          (
                            x
                          ) =>
                            x.label ===
                            "Amount"
                        )
                          ?.value ||
                        "-";

                      const sendMeth =
                        ex.sendingDetails.find(
                          (
                            x
                          ) =>
                            x.label ===
                            "Method"
                        )
                          ?.value ||
                        "-";

                      const recvAmt =
                        ex.receivingDetails.find(
                          (
                            x
                          ) =>
                            x.label ===
                            "Amount"
                        )
                          ?.value ||
                        "-";

                      const recvMeth =
                        ex.receivingDetails.find(
                          (
                            x
                          ) =>
                            x.label ===
                            "Method"
                        )
                          ?.value ||
                        "-";

                      return (
                        <tr
                          key={
                            ex.exchangeId
                          }
                          className="db__row"
                        >
                          <td>
                            <span className="db__id">
                              #
                              {
                                ex.exchangeId
                              }
                            </span>
                          </td>

                          <td>
                            <DirectionPill
                              direction={
                                ex.direction
                              }
                            />
                          </td>

                          <td>
                            <span className="db__meth">
                              {
                                sendMeth
                              }
                            </span>

                            <span className="db__amt">
                              {
                                sendAmt
                              }
                            </span>
                          </td>

                          <td>
                            <span className="db__meth">
                              {
                                recvMeth
                              }
                            </span>

                            <span className="db__amt">
                              {
                                recvAmt
                              }
                            </span>
                          </td>

                          <td>
                            <StatusBadge
                              status={
                                ex.status
                              }
                            />
                          </td>

                          <td>
                            <span className="db__date">
                              {formatDate(
                                ex.submittedAt
                              )}
                            </span>

                            <span className="db__rel">
                              {formatRelative(
                                ex.submittedAt
                              )}
                            </span>
                          </td>

                          <td>
                            <Link
                              to={`/exchange/details/${ex.exchangeId}`}
                              className="db__view-btn"
                            >
                              <ChevronRight size={16} />
                            </Link>
                          </td>

                        </tr>
                      );
                    }
                  )}

                </tbody>
              </table>

            </div>
          )}

        </section>

      </div>
    </div>
  );
}